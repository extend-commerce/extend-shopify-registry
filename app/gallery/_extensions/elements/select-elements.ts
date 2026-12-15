import type { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith } from "../../_pos/elements/shadow-dom";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { drawFieldIcon } from "./field-icons";
import { isExplicit, markExplicit } from "./form-defaults";
import { OPTION_SPEC, SELECT_SPEC } from "./form-element-specs";
import { ExtensionFieldElement, FIELD_STYLES, type FieldControl } from "./form-field-base";

const OPTION_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: none; }
`;

/** One choice of an `s-select`. It draws nothing itself: the select reads its props and its text and builds the native option. */
export class SOptionElement extends ExtensionElement {
  static readonly spec = OPTION_SPEC;
  static readonly styles = OPTION_STYLES;

  /** The value a form would send: the `value` prop, or the text when the prop was never set. */
  readValue(): string {
    if (isExplicit(this, "value")) return readText(this.getPropValue("value")) ?? "";
    return this.readLabel();
  }

  readLabel(): string {
    return (this.textContent ?? "").trim();
  }

  isSelected(): boolean {
    return this.getPropValue("selected") === true;
  }

  isDisabled(): boolean {
    return this.getPropValue("disabled") === true;
  }

  readAccessibilityLabel(): string | undefined {
    return readText(this.getPropValue("accessibilityLabel"));
  }

  setSelected(isSelected: boolean): void {
    this.setPropValue("selected", isSelected);
  }

  protected getPropValue(name: string): unknown {
    if (name === "selected" && !isExplicit(this, "selected")) return super.getPropValue("defaultSelected") === true;
    return super.getPropValue(name);
  }

  protected setPropValue(name: string, value: unknown): void {
    if (name === "value" || name === "selected") markExplicit(this, name);
    super.setPropValue(name, value);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    if (this.parentElement instanceof SSelectElement) this.parentElement.refreshOptions();
  }
}

const SELECT_STYLES = `
  ${FIELD_STYLES}
  select.control { appearance: none; -webkit-appearance: none; inline-size: 100%; padding-inline-end: calc(var(--ext-size-icon) + var(--ext-space-small-200)); cursor: pointer; }
  select.control:disabled { cursor: default; }
  .chevron { position: absolute; inset-inline-end: var(--ext-size-field-padding-inline); inset-block-start: 50%; transform: translateY(-50%); inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); color: var(--ext-color-field-label); pointer-events: none; }
  .chevron svg { display: block; inline-size: 100%; block-size: 100%; fill: currentColor; }
`;

function isOptionElement(node: Element): node is SOptionElement {
  return node instanceof SOptionElement;
}

export class SSelectElement extends ExtensionFieldElement {
  static readonly spec = SELECT_SPEC;
  static readonly styles = SELECT_STYLES;

  #observer: MutationObserver | undefined;

  connectedCallback(): void {
    super.connectedCallback();
    // An option's text is its label, and text is not a prop, so a change to it has to be watched for.
    this.#observer = new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true });
  }

  disconnectedCallback(): void {
    this.#observer?.disconnect();
    this.#observer = undefined;
  }

  refreshOptions(): void {
    this.requestUpdate();
  }

  protected createControl(): FieldControl {
    return document.createElement("select");
  }

  protected createTrailing(): HTMLElement[] {
    const chevron = createElementWith("span", "chevron");
    const drawing = drawFieldIcon("chevron-down");
    if (drawing) chevron.append(drawing);
    return [chevron];
  }

  /** With no value set, the chosen option says which is selected, then the placeholder, then the first option. */
  protected getPropValue(name: string): unknown {
    if (name === "value" && !isExplicit(this, "value")) return this.readInitialValue();
    return super.getPropValue(name);
  }

  protected readTypedValue(control: FieldControl): void {
    super.readTypedValue(control);
    for (const option of this.listOptions()) option.setSelected(option.readValue() === control.value);
  }

  protected isLabelFloated(control: FieldControl): boolean {
    return control.value !== "" || (readText(this.readOwn("placeholder")) ?? "") !== "";
  }

  protected renderControl(control: FieldControl): void {
    if (control instanceof HTMLSelectElement) this.syncOptions(control);
    super.renderControl(control);
  }

  // A rebuilt list starts on its first option, and assigning a select's value never moves a caret, so it is always written.
  protected writeControlValue(control: FieldControl, text: string): void {
    control.value = text;
  }

  private listOptions(): SOptionElement[] {
    return [...this.children].filter(isOptionElement);
  }

  private readInitialValue(): string {
    const options = this.listOptions();
    const chosen = options.find((option) => option.isSelected());
    if (chosen) return chosen.readValue();
    if ((readText(this.readOwn("placeholder")) ?? "") !== "") return "";
    return options[0]?.readValue() ?? "";
  }

  private syncOptions(select: HTMLSelectElement): void {
    const placeholder = readText(this.readOwn("placeholder")) ?? "";
    const entries = [
      ...(placeholder === "" ? [] : [{ value: "", label: placeholder, isDisabled: true, accessibilityLabel: undefined }]),
      ...this.listOptions().map((option) => ({ value: option.readValue(), label: option.readLabel(), isDisabled: option.isDisabled(), accessibilityLabel: option.readAccessibilityLabel() })),
    ];
    const signature = JSON.stringify(entries);
    if (select.dataset.signature === signature) return;
    select.dataset.signature = signature;
    select.replaceChildren(
      ...entries.map((entry) => {
        const native = document.createElement("option");
        native.value = entry.value;
        native.textContent = entry.label;
        native.disabled = entry.isDisabled;
        if (entry.accessibilityLabel !== undefined) native.setAttribute("aria-label", entry.accessibilityLabel);
        return native;
      }),
    );
  }
}

export const SELECT_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SOptionElement, SSelectElement];
