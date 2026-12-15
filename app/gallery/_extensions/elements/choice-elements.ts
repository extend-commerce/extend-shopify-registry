import type { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, hasAssignedContent, queryRequired } from "../../_pos/elements/shadow-dom";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { drawFieldIcon } from "./field-icons";
import { isExplicit, markExplicit } from "./form-defaults";
import { CHECK_VISUAL_STYLES } from "./form-control-styles";
import { CHOICE_LIST_SPEC, CHOICE_SPEC } from "./form-element-specs";
import { ERROR_ID } from "./form-field-base";

type ChoiceListVariant = "list" | "block" | "inline" | "grid";

const CHOICE_LIST_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .legend { margin-block-end: var(--ext-space-small-200); color: var(--ext-color-field-label); font-size: var(--ext-font-size-small); }
  :host([data-label-hidden]) .legend { position: absolute; inline-size: var(--ext-size-sr-only); block-size: var(--ext-size-sr-only); overflow: hidden; clip-path: inset(50%); margin: 0; }
  .choices { display: flex; flex-direction: column; }
  :host([data-variant="block"]) .choices, :host([data-variant="inline"]) .choices { overflow: hidden; border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-base); }
  :host([data-variant="inline"]) .choices { flex-direction: row; }
  :host([data-variant="grid"]) .choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ext-space-small-100); }
  :host([data-invalid][data-variant="block"]) .choices, :host([data-invalid][data-variant="inline"]) .choices { border-color: var(--ext-color-critical); }
  .error { margin-block-start: var(--ext-space-small-300); color: var(--ext-color-critical-text); font-size: var(--ext-font-size-small); line-height: var(--ext-font-line-height); }
`;

const CHOICE_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; min-inline-size: 0; }
  .row { display: flex; align-items: flex-start; gap: var(--ext-size-control-gap); padding-block: var(--ext-space-small-200); cursor: pointer; }
  :host([data-disabled]) .row { opacity: var(--ext-state-disabled-opacity); cursor: default; }
  .text-stack { flex: 1; min-inline-size: 0; display: flex; flex-direction: column; padding-block-start: var(--ext-space-small-500); }
  .content { color: var(--ext-color-field-value); }
  .details, .secondary { color: var(--ext-color-field-label); font-size: var(--ext-font-size-small); }
  .secondary { flex-shrink: 0; padding-block-start: var(--ext-space-small-500); }
  .secondary:not([data-filled]), .details:not([data-filled]) { display: none; }
  .selected-content { padding-block-end: var(--ext-space-small-200); padding-inline-start: calc(var(--ext-size-control) + var(--ext-size-control-gap)); }
  .selected-content[hidden] { display: none; }
  :host([data-variant="block"]) .row { padding: var(--ext-space-base); }
  :host([data-variant="block"]) .selected-content { padding-inline: var(--ext-space-base); padding-inline-start: calc(var(--ext-space-base) + var(--ext-size-control) + var(--ext-size-control-gap)); }
  :host([data-variant="block"]:not(:last-child)) { box-shadow: inset 0 calc(-1 * var(--ext-size-border-base)) 0 var(--ext-color-border); }
  :host([data-variant="inline"]:not(:last-child)) { box-shadow: inset calc(-1 * var(--ext-size-border-base)) 0 0 var(--ext-color-border); }
  :host([data-variant="inline"]) { flex: 1; }
  :host([data-variant="inline"]) .row, :host([data-variant="grid"]) .row { position: relative; justify-content: center; padding: var(--ext-space-base); text-align: center; }
  :host([data-variant="inline"]) .box, :host([data-variant="grid"]) .box { position: absolute; inset: 0; inline-size: auto; block-size: auto; }
  :host([data-variant="inline"]) .visual, :host([data-variant="grid"]) .visual { display: none; }
  :host([data-variant="inline"]) .text-stack, :host([data-variant="grid"]) .text-stack { flex: 0 1 auto; padding-block-start: 0; }
  :host([data-variant="inline"]) .selected-content, :host([data-variant="grid"]) .selected-content { display: none; }
  :host([data-variant="grid"]) { border-radius: var(--ext-radius-base); box-shadow: inset 0 0 0 var(--ext-size-border-base) var(--ext-color-border); }
  :host([data-variant="block"][data-selected]), :host([data-variant="inline"][data-selected]), :host([data-variant="grid"][data-selected]) { background: var(--ext-color-selected-fill); box-shadow: inset 0 0 0 var(--ext-size-border-base) var(--ext-color-action); }
  :host([data-error]) .visual { border-color: var(--ext-color-critical); }
  ${CHECK_VISUAL_STYLES}
`;

/** A group of choices: radios for one, checkboxes for several. It owns `values`, and the choices only report what the buyer pressed. */
export class SChoiceListElement extends ExtensionElement {
  static readonly spec = CHOICE_LIST_SPEC;
  static readonly styles = CHOICE_LIST_STYLES;

  constructor() {
    super();
    this.addEventListener("keydown", (event) => this.moveWithArrowKeys(event));
  }

  protected buildContent(root: ShadowRoot): void {
    const legend = createElementWith("div", "legend");
    legend.id = "legend";
    const slot = createSlot();
    slot.addEventListener("slotchange", () => this.requestUpdate());
    const error = createElementWith("div", "error");
    error.id = ERROR_ID;
    error.setAttribute("role", "alert");
    error.hidden = true;
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(legend, createElementWith("div", "choices", slot), error, responsive);
  }

  /** The values chosen. Once `values` was set it wins. Before that, the choices that say they are selected decide. */
  readValues(): string[] {
    if (isExplicit(this, "values")) return readValueList(super.getPropValue("values"));
    const chosen = this.listChoices().filter((choice) => choice.isSelected()).map((choice) => choice.readValue());
    return this.getPropValue("multiple") === true ? chosen : chosen.slice(0, 1);
  }

  readVariant(): ChoiceListVariant {
    const variant = this.getPropValue("variant");
    return variant === "block" || variant === "inline" || variant === "grid" ? variant : "list";
  }

  isMultiple(): boolean {
    return this.getPropValue("multiple") === true;
  }

  /** Called by a choice when its own props change. */
  refreshChoices(): void {
    this.requestUpdate();
  }

  /** The buyer pressed a choice. `input` fires now, from the choice's own native event, and `change` follows in `announceChange`. */
  applyUserChoice(choice: SChoiceElement, isChecked: boolean): void {
    const value = choice.readValue();
    const current = this.readValues();
    const next = this.isMultiple() ? toggleValue(current, value, isChecked) : readSingleChoice(value, isChecked);
    this.setPropValue("values", next);
    this.syncChoices(next);
  }

  announceInput(): void {
    this.emit("input");
  }

  announceChange(): void {
    this.emit("change");
  }

  protected getPropValue(name: string): unknown {
    if (name === "values") return this.readValues();
    return super.getPropValue(name);
  }

  protected setPropValue(name: string, value: unknown): void {
    if (name === "values") markExplicit(this, name);
    super.setPropValue(name, value);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const label = readText(this.getPropValue("label")) ?? "";
    const legend = queryRequired(root, ".legend");
    legend.textContent = label;
    legend.hidden = label === "";
    this.toggleAttribute("data-label-hidden", this.getPropValue("labelAccessibilityVisibility") === "exclusive");
    this.dataset.variant = this.readVariant();
    const error = readText(this.getPropValue("error")) ?? "";
    const errorElement = queryRequired(root, ".error");
    errorElement.textContent = error;
    errorElement.hidden = error === "";
    this.toggleAttribute("data-invalid", error !== "");
    this.setAttribute("role", this.isMultiple() ? "group" : "radiogroup");
    if (label === "") this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", label);
    this.syncChoices(this.readValues());
  }

  private listChoices(): SChoiceElement[] {
    return [...this.children].filter((child): child is SChoiceElement => child instanceof SChoiceElement);
  }

  private syncChoices(values: readonly string[]): void {
    const choices = this.listChoices();
    const isDisabled = this.getPropValue("disabled") === true;
    const hasError = readText(this.getPropValue("error")) !== undefined;
    const chosen = choices.find((choice) => values.includes(choice.readValue()));
    const tabStop = this.isMultiple() ? undefined : (chosen ?? choices.find((choice) => !isDisabled && !choice.isDisabled()));
    for (const choice of choices) {
      const shouldSelect = values.includes(choice.readValue());
      if (choice.isSelected() !== shouldSelect) choice.setSelected(shouldSelect);
      choice.applyList({ variant: this.readVariant(), isMultiple: this.isMultiple(), isDisabled, hasError, isTabStop: tabStop === undefined || choice === tabStop });
    }
  }

  private moveWithArrowKeys(event: KeyboardEvent): void {
    if (this.isMultiple() || this.getPropValue("disabled") === true) return;
    const step = readArrowStep(event.key);
    if (step === 0) return;
    const choices = this.listChoices().filter((choice) => !choice.isDisabled());
    const pressed = event.target;
    const from = choices.findIndex((choice) => choice === pressed || (pressed instanceof Node && choice.contains(pressed)));
    if (from < 0) return;
    event.preventDefault();
    const target = choices[(from + step + choices.length) % choices.length];
    this.applyUserChoice(target, true);
    this.announceInput();
    this.announceChange();
    target.focusControl();
  }
}

function toggleValue(values: readonly string[], value: string, isChecked: boolean): string[] {
  const others = values.filter((item) => item !== value);
  return isChecked ? [...others, value] : others;
}

function readSingleChoice(value: string, isChecked: boolean): string[] {
  return isChecked ? [value] : [];
}

function readArrowStep(key: string): 1 | -1 | 0 {
  if (key === "ArrowDown" || key === "ArrowRight") return 1;
  if (key === "ArrowUp" || key === "ArrowLeft") return -1;
  return 0;
}

function readValueList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

interface ListState {
  readonly variant: ChoiceListVariant;
  readonly isMultiple: boolean;
  readonly isDisabled: boolean;
  readonly hasError: boolean;
  readonly isTabStop: boolean;
}

/** One choice of an `s-choice-list`. What it shows depends on the list, which hands its variant down after each render. */
export class SChoiceElement extends ExtensionElement {
  static readonly spec = CHOICE_SPEC;
  static readonly styles = CHOICE_STYLES;

  #list: ListState = { variant: "list", isMultiple: false, isDisabled: false, hasError: false, isTabStop: true };

  protected buildContent(root: ShadowRoot): void {
    const control = document.createElement("input");
    control.type = "radio";
    control.id = "control";
    control.classList.add("control");
    // The list fires `input` itself, so it always carries the new values and has the list as its target.
    control.addEventListener("input", (event) => {
      event.stopPropagation();
      const list = this.findList();
      list?.applyUserChoice(this, control.checked);
      list?.announceInput();
    });
    control.addEventListener("change", (event) => {
      event.stopPropagation();
      this.findList()?.announceChange();
    });
    const check = drawFieldIcon("check");
    const box = createElementWith("span", "box", control, createElementWith("span", "visual", ...(check ? [check] : [])));
    const content = createElementWith("span", "content", createSlot());
    const details = createElementWith("span", "details", createSlot("details"));
    details.id = "details";
    const secondary = createElementWith("span", "secondary", createSlot("secondary-content"));
    this.watchSlot(details);
    this.watchSlot(secondary);
    const row = createElementWith("label", "row", box, createElementWith("span", "text-stack", content, details), secondary);
    row.setAttribute("for", "control");
    const selectedSlot = createSlot("selected-content");
    selectedSlot.addEventListener("slotchange", () => this.requestUpdate());
    const selected = createElementWith("div", "selected-content", selectedSlot);
    selected.hidden = true;
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(row, selected, responsive);
  }

  /** The value the list reports: the `value` prop, or the text when the prop was never set. */
  readValue(): string {
    if (isExplicit(this, "value")) return readText(this.getPropValue("value")) ?? "";
    return (this.textContent ?? "").trim();
  }

  isSelected(): boolean {
    return this.getPropValue("selected") === true;
  }

  isDisabled(): boolean {
    return this.getPropValue("disabled") === true || this.#list.isDisabled;
  }

  setSelected(isSelected: boolean): void {
    this.setPropValue("selected", isSelected);
  }

  applyList(state: ListState): void {
    this.#list = state;
    this.requestUpdate();
  }

  focusControl(): void {
    this.shadowRoot?.querySelector<HTMLElement>(".control")?.focus();
  }

  protected getPropValue(name: string): unknown {
    if (name === "selected" && !isExplicit(this, "selected")) return super.getPropValue("defaultSelected") === true;
    return super.getPropValue(name);
  }

  protected setPropValue(name: string, value: unknown): void {
    if (name === "value" || name === "selected") markExplicit(this, name);
    super.setPropValue(name, value);
    this.findList()?.refreshChoices();
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const control = queryRequired<HTMLInputElement>(root, ".control");
    const isSelected = this.isSelected();
    control.type = this.#list.isMultiple ? "checkbox" : "radio";
    if (control.checked !== isSelected) control.checked = isSelected;
    control.disabled = this.isDisabled();
    control.tabIndex = this.#list.isTabStop ? 0 : -1;
    control.value = this.readValue();
    const label = readText(this.getPropValue("accessibilityLabel"));
    if (label === undefined) control.removeAttribute("aria-label");
    else control.setAttribute("aria-label", label);
    queryRequired(root, ".box").dataset.kind = this.#list.isMultiple ? "checkbox" : "radio";
    this.dataset.variant = this.#list.variant;
    this.toggleAttribute("data-selected", isSelected);
    this.toggleAttribute("data-disabled", control.disabled);
    this.toggleAttribute("data-error", this.getPropValue("error") === true || this.#list.hasError);
    queryRequired(root, ".selected-content").hidden = !isSelected || !hasAssignedContent(queryRequired<HTMLSlotElement>(root, ".selected-content slot"));
    if (queryRequired(root, ".details").hasAttribute("data-filled")) control.setAttribute("aria-describedby", "details");
    else control.removeAttribute("aria-describedby");
  }

  private findList(): SChoiceListElement | undefined {
    return this.parentElement instanceof SChoiceListElement ? this.parentElement : undefined;
  }

  private watchSlot(wrapper: HTMLElement): void {
    const slot = queryRequired<HTMLSlotElement>(wrapper, "slot");
    slot.addEventListener("slotchange", () => wrapper.toggleAttribute("data-filled", slot.assignedNodes({ flatten: true }).length > 0));
  }
}

export const CHOICE_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SChoiceElement, SChoiceListElement];
