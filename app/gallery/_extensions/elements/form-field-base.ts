import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, hasAssignedContent, queryRequired } from "../../_pos/elements/shadow-dom";
import { drawFieldIcon } from "./field-icons";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { isExplicit, markExplicit } from "./form-defaults";

export const CONTROL_ID = "control";
export const ERROR_ID = "error";

export type FieldControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** The labelled box that every field in checkout and customer accounts shares. The label sits inside the box and floats up once there is a value or focus. */
export const FIELD_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .frame { position: relative; display: flex; align-items: center; box-sizing: border-box; min-block-size: var(--ext-size-field-height); background: var(--ext-color-surface); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-base); cursor: text; }
  .frame:focus-within { border-color: var(--ext-color-action); box-shadow: 0 0 0 var(--ext-size-border-base) var(--ext-color-action); }
  :host([data-invalid]) .frame { border-color: var(--ext-color-critical); box-shadow: 0 0 0 var(--ext-size-border-base) var(--ext-color-critical); }
  :host([data-disabled]) .frame { background: var(--ext-color-subdued-fill); opacity: var(--ext-state-disabled-opacity); cursor: default; }
  .icon { display: none; flex-shrink: 0; margin-inline-start: var(--ext-size-field-padding-inline); inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); color: var(--ext-color-field-label); }
  .icon svg { display: block; inline-size: 100%; block-size: 100%; fill: currentColor; }
  :host([data-has-icon]) .icon { display: block; }
  .body { position: relative; flex: 1; min-inline-size: 0; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; padding-inline: var(--ext-size-field-padding-inline); padding-block: var(--ext-space-base); }
  :host([data-has-label]) .body { justify-content: flex-end; padding-block-start: calc(var(--ext-space-small-200) + var(--ext-font-size-small) * var(--ext-font-line-height)); padding-block-end: var(--ext-space-small-200); }
  .label { position: absolute; inset-inline: var(--ext-size-field-padding-inline); inset-block-start: 50%; transform: translateY(-50%); margin: 0; overflow: hidden; color: var(--ext-color-field-label); font-size: var(--ext-font-size-body); line-height: var(--ext-font-line-height); white-space: nowrap; text-overflow: ellipsis; pointer-events: none; }
  :host([data-floated]) .label, .frame:focus-within .label { inset-block-start: var(--ext-space-small-200); transform: none; font-size: var(--ext-font-size-small); }
  :host([data-label-hidden]) .label { inset: auto; inline-size: var(--ext-size-sr-only); block-size: var(--ext-size-sr-only); overflow: hidden; clip-path: inset(50%); transform: none; }
  .entry { display: flex; align-items: baseline; gap: var(--ext-space-small-400); min-block-size: calc(var(--ext-font-size-body) * var(--ext-font-line-height)); }
  .control { flex: 1; min-inline-size: 0; box-sizing: border-box; margin: 0; padding: 0; border: 0; border-radius: 0; background: none; outline: none; color: var(--ext-color-field-value); font: inherit; font-size: var(--ext-font-size-body); line-height: var(--ext-font-line-height); }
  .control::placeholder { color: var(--ext-color-field-label); opacity: 0; }
  .frame:focus-within .control::placeholder { opacity: 1; }
  .control:disabled { cursor: default; }
  .affix { display: none; flex-shrink: 0; color: var(--ext-color-field-label); }
  :host([data-has-value]) .affix:not(:empty), :host(:not([data-has-label])) .affix:not(:empty), .frame:focus-within .affix:not(:empty) { display: inline; }
  .accessory { flex-shrink: 0; display: flex; align-items: center; margin-inline-end: var(--ext-space-small-200); }
  .accessory[hidden] { display: none; }
  .error { margin-block-start: var(--ext-space-small-300); padding-inline: var(--ext-size-field-padding-inline); color: var(--ext-color-critical-text); font-size: var(--ext-font-size-small); line-height: var(--ext-font-line-height); }
`;

/** The slot that holds a button or clickable inside the frame. It hides itself when nothing is slotted. */
export function createAccessory(): HTMLElement {
  const slot = createSlot("accessory");
  const accessory = createElementWith("div", "accessory", slot);
  accessory.hidden = true;
  slot.addEventListener("slotchange", () => {
    accessory.hidden = !hasAssignedContent(slot);
  });
  return accessory;
}

/**
 * The part that every labelled field shares: a native control inside a frame, a `value` that follows what the buyer
 * types, `change` fired again at the host because the control's own `change` does not cross the shadow boundary, an
 * error line that is announced and tied to the control, and a label tied to the control.
 * `input`, `focus` and `blur` are composed, so they reach the host with the host as their target.
 */
export abstract class ExtensionFieldElement extends ExtensionElement {
  static readonly styles: string = FIELD_STYLES;

  protected abstract createControl(): FieldControl;

  protected createTrailing(): HTMLElement[] {
    return [];
  }

  protected buildContent(root: ShadowRoot): void {
    const control = this.createControl();
    control.id = CONTROL_ID;
    control.classList.add("control");
    control.addEventListener("input", () => this.readTypedValue(control));
    control.addEventListener("change", (event) => {
      event.stopPropagation();
      this.readTypedValue(control);
      this.emit("change");
      this.afterChange();
    });
    const label = createElementWith("label", "label");
    label.setAttribute("for", CONTROL_ID);
    const entry = createElementWith("div", "entry", createElementWith("span", "affix prefix"), control, createElementWith("span", "affix suffix"));
    const frame = createElementWith("div", "frame", createElementWith("span", "icon"), createElementWith("div", "body", label, entry), ...this.createTrailing());
    frame.addEventListener("click", (event) => {
      if (event.target === frame || (event.target instanceof HTMLElement && event.target.closest(".body"))) control.focus();
    });
    const error = createElementWith("div", "error");
    error.id = ERROR_ID;
    error.setAttribute("role", "alert");
    error.hidden = true;
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(frame, error, responsive);
  }

  /** A value that was never set falls back to `defaultValue`. Setting it, even to the empty string, ends that. */
  protected getPropValue(name: string): unknown {
    if (name === "value" && !isExplicit(this, "value")) return readText(this.readOwn("defaultValue")) ?? "";
    return super.getPropValue(name);
  }

  protected setPropValue(name: string, value: unknown): void {
    if (name === "value") markExplicit(this, name);
    super.setPropValue(name, value);
  }

  /** Runs right after `change` fired. A date field uses it to report an invalid date. */
  protected afterChange(): void {}

  /** The text the buyer typed, as the control holds it. A subclass may clean it first. */
  protected readTypedValue(control: FieldControl): void {
    this.setPropValue("value", control.value);
  }

  /** True when the label should sit on top of the field. The label floats once there is a value, or on focus. */
  protected isLabelFloated(control: FieldControl): boolean {
    return control.value !== "";
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const control = queryRequired<FieldControl>(root, ".control");
    this.renderControl(control);
    this.renderChrome(root, control);
  }

  protected renderControl(control: FieldControl): void {
    this.writeControlValue(control, readText(this.getPropValue("value")) ?? "");
    control.disabled = this.readOwn("disabled") === true;
    control.required = this.readOwn("required") === true;
    this.setOptionalAttribute(control, "name", readText(this.readOwn("name")));
    this.setOptionalAttribute(control, "autocomplete", readText(this.readOwn("autocomplete")));
    if (control instanceof HTMLSelectElement) return;
    control.readOnly = this.readOwn("readOnly") === true;
    control.placeholder = readText(this.readOwn("placeholder")) ?? "";
    const maxLength = this.readOwn("maxLength");
    const minLength = this.readOwn("minLength");
    if (typeof maxLength === "number") control.maxLength = maxLength;
    else control.removeAttribute("maxlength");
    if (typeof minLength === "number") control.minLength = minLength;
    else control.removeAttribute("minlength");
  }

  /**
   * Writes the value only when it differs, because assigning the same text to a control moves the caret.
   * A different text is written with the caret kept where the buyer had it, as far as the new text reaches.
   */
  protected writeControlValue(control: FieldControl, text: string): void {
    if (control.value === text) return;
    const root = control.getRootNode();
    const hasFocus = root instanceof ShadowRoot && root.activeElement === control;
    const caret = hasFocus && !(control instanceof HTMLSelectElement) ? control.selectionStart : null;
    control.value = text;
    if (caret !== null && !(control instanceof HTMLSelectElement)) control.setSelectionRange(Math.min(caret, text.length), Math.min(caret, text.length));
  }

  protected renderChrome(root: ShadowRoot, control: FieldControl): void {
    const label = readText(this.readOwn("label")) ?? "";
    const isLabelHidden = this.readOwn("labelAccessibilityVisibility") === "exclusive";
    const labelElement = queryRequired(root, ".label");
    labelElement.textContent = label;
    labelElement.hidden = label === "";
    const prefix = readText(this.readOwn("prefix")) ?? "";
    const suffix = readText(this.readOwn("suffix")) ?? "";
    queryRequired(root, ".prefix").textContent = prefix;
    queryRequired(root, ".suffix").textContent = suffix;
    this.renderIcon(root);
    const error = readText(this.readOwn("error")) ?? "";
    const errorElement = queryRequired(root, ".error");
    errorElement.textContent = error;
    errorElement.hidden = error === "";
    control.setAttribute("aria-invalid", String(error !== ""));
    if (error === "") control.removeAttribute("aria-describedby");
    else control.setAttribute("aria-describedby", ERROR_ID);
    if (control.required) control.setAttribute("aria-required", "true");
    else control.removeAttribute("aria-required");
    this.toggleAttribute("data-invalid", error !== "");
    this.toggleAttribute("data-disabled", control.disabled);
    this.toggleAttribute("data-has-label", label !== "" && !isLabelHidden);
    this.toggleAttribute("data-label-hidden", label !== "" && isLabelHidden);
    this.toggleAttribute("data-has-value", control.value !== "");
    this.toggleAttribute("data-floated", this.isLabelFloated(control));
  }

  protected setOptionalAttribute(element: HTMLElement, name: string, value: string | undefined): void {
    if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }

  private renderIcon(root: ShadowRoot): void {
    const icon = queryRequired(root, ".icon");
    const name = readText(this.readOwn("icon"));
    const drawing = drawFieldIcon(name);
    icon.replaceChildren(...(drawing ? [drawing] : []));
    this.toggleAttribute("data-has-icon", drawing !== undefined);
  }
}
