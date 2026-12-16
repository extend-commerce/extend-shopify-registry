import type { ElementSpec } from "./element-spec";
import { createButton, createElementWith, createSlot, hasAssignedContent, queryRequired } from "./form-dom";
import { createFieldFrame } from "./form-field-frame";
import { ENTRY_PROPS, FIELD_EVENTS } from "./form-specs";
import { readText, TextFieldBase, type TextControl } from "./form-text-field-base";
import { clampNumber, sanitizeNumberText } from "./form-values";
import { ID_PROP } from "./shared-specs";

const STEPPER_STYLES = `
  .accessory { flex-shrink: 0; display: flex; align-items: center; }
  .step { display: none; flex-shrink: 0; place-items: center; box-sizing: border-box; padding: 0; border: 0; border-radius: var(--pos-radius-control); background: var(--pos-color-secondary-fill); color: var(--pos-color-link); font: inherit; font-size: var(--pos-font-size-heading-3); line-height: 1; inline-size: var(--pos-size-button-height); block-size: var(--pos-size-button-height); cursor: pointer; }
  .step:disabled { opacity: var(--pos-state-disabled-opacity); cursor: default; }
  :host([data-stepper]) .frame { justify-content: center; min-block-size: var(--pos-size-button-height); padding-inline: 0; background: none; border-color: transparent; }
  :host([data-stepper]) .body { flex: 0 0 var(--pos-size-stepper-value-width); }
  :host([data-stepper]) .label, :host([data-stepper]) .details, :host([data-stepper]) .error, :host([data-stepper]) .accessory { display: none; }
  :host([data-stepper]) .control { text-align: center; }
  :host([data-stepper]) .step { display: grid; }
`;

const STEPPER_ICON_MINUS = "−";
const STEPPER_ICON_PLUS = "+";

function readBound(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

export class SNumberFieldElement extends TextFieldBase {
  static readonly spec: ElementSpec = {
    tag: "s-number-field",
    props: {
      ...ID_PROP,
      ...ENTRY_PROPS,
      max: { type: "number" },
      min: { type: "number" },
      controls: { type: "keyword", values: ["auto", "none", "stepper"], default: "auto" },
      inputMode: { type: "keyword", values: ["decimal", "numeric"] },
    },
    events: FIELD_EVENTS,
    slots: ["accessory"],
  };

  static readonly styles = `${TextFieldBase.styles} ${STEPPER_STYLES}`;

  // HTMLElement already has an `inputMode`. This accessor sends it through the same checks as the other properties.
  get inputMode(): string {
    return readText(this.getPropValue("inputMode"));
  }

  set inputMode(value: string) {
    this.setPropValue("inputMode", value);
  }

  protected createControl(): TextControl {
    const input = document.createElement("input");
    input.type = "text";
    return input;
  }

  protected buildFrame(control: TextControl): HTMLElement[] {
    const slot = createSlot("accessory");
    slot.addEventListener("slotchange", () => this.requestUpdate());
    const decrease = createButton("step decrease", "Decrease", STEPPER_ICON_MINUS);
    const increase = createButton("step increase", "Increase", STEPPER_ICON_PLUS);
    decrease.addEventListener("click", () => this.#step(-1));
    increase.addEventListener("click", () => this.#step(1));
    const nodes = createFieldFrame([control], [createElementWith("div", "accessory", slot), increase]);
    nodes[0].prepend(decrease);
    return nodes;
  }

  protected readTypedValue(control: TextControl): string {
    const text = sanitizeNumberText(control.value, { allowDecimal: this.#allowsDecimal() });
    if (text !== control.value) control.value = text;
    return text;
  }

  protected commitValue(): void {
    const number = Number(this.getPropValue("value"));
    if (this.getPropValue("value") === "" || Number.isNaN(number)) return;
    this.setPropValue("value", String(this.#clamp(number)));
  }

  protected renderContent(root: ShadowRoot): void {
    const isStepper = this.#isStepper();
    this.toggleAttribute("data-stepper", isStepper);
    if (isStepper && this.#readNumber() === undefined) this.setPropValue("value", String(this.#clamp(0)));
    super.renderContent(root);
    queryRequired(root, ".accessory").hidden = !hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot[name=accessory]"));
    const control = queryRequired<TextControl>(root, ".control");
    if (this.inputMode) control.inputMode = this.inputMode;
    else control.removeAttribute("inputmode");
    const number = this.#readNumber();
    const { min, max } = this.#readBounds();
    queryRequired<HTMLButtonElement>(root, ".decrease").disabled = this.getPropValue("disabled") === true || (number !== undefined && min !== undefined && number <= min);
    queryRequired<HTMLButtonElement>(root, ".increase").disabled = this.getPropValue("disabled") === true || (number !== undefined && max !== undefined && number >= max);
  }

  #isStepper(): boolean {
    return this.getPropValue("controls") === "stepper";
  }

  // Shopify says a stepper accepts whole numbers only, and the numeric keyboard has no decimal point.
  #allowsDecimal(): boolean {
    return !this.#isStepper() && this.inputMode !== "numeric";
  }

  #readBounds(): { min?: number; max?: number } {
    return { min: readBound(this.getPropValue("min")), max: readBound(this.getPropValue("max")) };
  }

  #clamp(value: number): number {
    return clampNumber(value, this.#readBounds());
  }

  #readNumber(): number | undefined {
    const text = readText(this.getPropValue("value"));
    if (text === "") return undefined;
    const number = Number(text);
    return Number.isNaN(number) ? undefined : number;
  }

  #step(direction: 1 | -1): void {
    const current = this.#readNumber() ?? 0;
    const next = this.#clamp(Math.round(current) + direction);
    if (next === current) return;
    this.setPropValue("value", String(next));
    this.emit("input");
    this.emit("change");
  }
}
