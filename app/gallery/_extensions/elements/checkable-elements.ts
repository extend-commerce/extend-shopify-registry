import { runCommand } from "../../_pos/elements/command-target";
import type { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, hasAssignedContent, queryRequired } from "../../_pos/elements/shadow-dom";
import { drawFieldIcon } from "./field-icons";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { isExplicit, markExplicit } from "./form-defaults";
import { CHECK_VISUAL_STYLES } from "./form-control-styles";
import { CHECKBOX_SPEC, CONSENT_CHECKBOX_SPEC, SWITCH_SPEC } from "./form-element-specs";
import { ERROR_ID } from "./form-field-base";

const CHECKABLE_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .row { display: flex; align-items: flex-start; gap: var(--ext-size-control-gap); cursor: pointer; }
  :host([data-disabled]) .row { opacity: var(--ext-state-disabled-opacity); cursor: default; }
  .text { padding-block-start: var(--ext-space-small-500); color: var(--ext-color-field-value); }
  :host([data-label-slotted]) .label-text { display: none; }
  .error { margin-block-start: var(--ext-space-small-300); color: var(--ext-color-critical-text); font-size: var(--ext-font-size-small); line-height: var(--ext-font-line-height); }
  ${CHECK_VISUAL_STYLES}
`;

const SWITCH_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: var(--ext-size-control-gap); cursor: pointer; }
  :host([data-disabled]) .row { opacity: var(--ext-state-disabled-opacity); cursor: default; }
  .text { color: var(--ext-color-field-value); }
  .track { position: relative; flex-shrink: 0; inline-size: var(--ext-size-switch-width); block-size: var(--ext-size-switch-height); }
  .track .control { position: absolute; inset: 0; z-index: 1; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .groove { position: absolute; inset: 0; box-sizing: border-box; border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-max); background: var(--ext-color-subdued-fill); }
  .knob { position: absolute; inset-block: var(--ext-space-small-500); inset-inline-start: var(--ext-space-small-500); display: flex; align-items: center; justify-content: center; box-sizing: border-box; aspect-ratio: 1; border-radius: var(--ext-radius-max); background: var(--ext-color-surface); color: var(--ext-color-action); box-shadow: 0 0 0 var(--ext-size-border-base) var(--ext-color-border); }
  .knob svg { display: block; inline-size: 70%; block-size: 70%; fill: currentColor; opacity: 0; }
  .control:checked + .groove { background: var(--ext-color-action); border-color: var(--ext-color-action); }
  .control:checked + .groove .knob { inset-inline-start: auto; inset-inline-end: var(--ext-space-small-500); }
  .control:checked + .groove .knob svg { opacity: 1; }
  .control:focus-visible + .groove { outline: var(--ext-state-focus-width) solid var(--ext-color-action); outline-offset: var(--ext-size-border-base); }
`;

/** What a checkbox and a switch have in common: a native checkbox, a `checked` that follows the buyer, `change`, and the command a change sends. */
abstract class CheckableElement extends ExtensionElement {
  protected abstract createRow(control: HTMLInputElement): HTMLElement;

  protected buildContent(root: ShadowRoot): void {
    const control = document.createElement("input");
    control.type = "checkbox";
    control.id = "control";
    control.classList.add("control");
    control.addEventListener("input", () => this.setPropValue("checked", control.checked));
    control.addEventListener("change", (event) => {
      event.stopPropagation();
      this.setPropValue("checked", control.checked);
      this.emit("change");
      this.sendCommand();
    });
    const error = createElementWith("div", "error");
    error.id = ERROR_ID;
    error.setAttribute("role", "alert");
    error.hidden = true;
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(this.createRow(control), error, responsive);
  }

  protected getPropValue(name: string): unknown {
    if (name === "checked" && !isExplicit(this, "checked")) return this.readOwn("defaultChecked") === true;
    return super.getPropValue(name);
  }

  protected setPropValue(name: string, value: unknown): void {
    if (name === "checked") markExplicit(this, name);
    super.setPropValue(name, value);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const control = queryRequired<HTMLInputElement>(root, ".control");
    const isChecked = this.getPropValue("checked") === true;
    if (control.checked !== isChecked) control.checked = isChecked;
    control.disabled = this.readOwn("disabled") === true;
    control.required = this.readOwn("required") === true;
    const name = readText(this.readOwn("name"));
    if (name === undefined) control.removeAttribute("name");
    else control.name = name;
    const value = readText(this.readOwn("value"));
    if (value === undefined) control.removeAttribute("value");
    else control.value = value;
    const accessibilityLabel = readText(this.readOwn("accessibilityLabel"));
    if (accessibilityLabel === undefined) control.removeAttribute("aria-label");
    else control.setAttribute("aria-label", accessibilityLabel);
    const label = readText(this.readOwn("label")) ?? "";
    queryRequired(root, ".label-text").textContent = label;
    const error = readText(this.readOwn("error")) ?? "";
    const errorElement = queryRequired(root, ".error");
    errorElement.textContent = error;
    errorElement.hidden = error === "";
    control.setAttribute("aria-invalid", String(error !== ""));
    if (error === "") control.removeAttribute("aria-describedby");
    else control.setAttribute("aria-describedby", ERROR_ID);
    this.toggleAttribute("data-invalid", error !== "");
    this.toggleAttribute("data-disabled", control.disabled);
    this.toggleAttribute("data-checked", isChecked);
  }

  /** A change runs the command at the element `commandFor` names, as a button does when it is pressed. */
  private sendCommand(): void {
    const commandFor = readText(this.readOwn("commandFor"));
    if (commandFor === undefined) return;
    runCommand(this, readText(this.readOwn("command")) ?? "--auto", commandFor);
  }
}

function createLabelText(): HTMLElement {
  return createElementWith("span", "text", createElementWith("span", "label-text"));
}

export class SCheckboxElement extends CheckableElement {
  static readonly spec = CHECKBOX_SPEC;
  static readonly styles = CHECKABLE_STYLES;

  protected listSlotNames(): readonly string[] {
    return ["label"];
  }

  protected createRow(control: HTMLInputElement): HTMLElement {
    const check = drawFieldIcon("check");
    const box = createElementWith("span", "box", control, createElementWith("span", "visual", ...(check ? [check] : [])));
    box.dataset.kind = "checkbox";
    const text = createLabelText();
    for (const slotName of this.listSlotNames()) {
      const slot = createSlot(slotName);
      slot.addEventListener("slotchange", () => this.toggleAttribute(`data-${slotName}-slotted`, hasAssignedContent(slot)));
      text.append(slot);
    }
    const row = createElementWith("label", "row", box, text);
    row.setAttribute("for", "control");
    return row;
  }
}

/** A checkbox that records consent for a marketing policy. The policy is a label for the store's records, so it changes no drawing. */
export class SConsentCheckboxElement extends SCheckboxElement {
  static readonly spec = CONSENT_CHECKBOX_SPEC;

  protected listSlotNames(): readonly string[] {
    return ["required"];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const policy = readText(this.readOwn("policy"));
    if (policy === undefined) delete this.dataset.policy;
    else this.dataset.policy = policy;
  }
}

export class SSwitchElement extends CheckableElement {
  static readonly spec = SWITCH_SPEC;
  static readonly styles = SWITCH_STYLES;

  protected createRow(control: HTMLInputElement): HTMLElement {
    control.setAttribute("role", "switch");
    const check = drawFieldIcon("check");
    const knob = createElementWith("span", "knob", ...(check ? [check] : []));
    const track = createElementWith("span", "track", control, createElementWith("span", "groove", knob));
    const row = createElementWith("label", "row", createLabelText(), track);
    row.setAttribute("for", "control");
    return row;
  }
}

export const CHECKABLE_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SCheckboxElement, SConsentCheckboxElement, SSwitchElement];
