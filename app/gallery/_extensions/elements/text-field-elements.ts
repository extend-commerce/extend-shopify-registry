import type { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, queryRequired } from "../../_pos/elements/shadow-dom";
import { drawFieldIcon } from "./field-icons";
import {
  CONSENT_PHONE_FIELD_SPEC,
  EMAIL_FIELD_SPEC,
  MONEY_FIELD_SPEC,
  NUMBER_FIELD_SPEC,
  PASSWORD_FIELD_SPEC,
  PHONE_FIELD_SPEC,
  TEXT_AREA_SPEC,
  TEXT_FIELD_SPEC,
  URL_FIELD_SPEC,
} from "./form-element-specs";
import { createAccessory, ExtensionFieldElement, FIELD_STYLES, type FieldControl } from "./form-field-base";
import { canStepNumber, stepNumberText, type StepLimits } from "./number-steps";

function createInput(type: string, inputMode?: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = type;
  if (inputMode) input.inputMode = inputMode;
  return input;
}

export class STextFieldElement extends ExtensionFieldElement {
  static readonly spec = TEXT_FIELD_SPEC;

  /** `prefix` is already an XML getter on every element, so the base class skips it and a field that has the prop needs its own accessor. */
  get prefix(): string {
    return readText(this.getPropValue("prefix")) ?? "";
  }

  set prefix(value: string | null) {
    this.setPropValue("prefix", value);
  }

  protected createControl(): FieldControl {
    return createInput("text");
  }

  protected createTrailing(): HTMLElement[] {
    return [createAccessory()];
  }
}

export class SEmailFieldElement extends ExtensionFieldElement {
  static readonly spec = EMAIL_FIELD_SPEC;

  protected createControl(): FieldControl {
    return createInput("text", "email");
  }

  protected createTrailing(): HTMLElement[] {
    return [createAccessory()];
  }
}

export class SPasswordFieldElement extends ExtensionFieldElement {
  static readonly spec = PASSWORD_FIELD_SPEC;

  protected createControl(): FieldControl {
    return createInput("password");
  }

  protected createTrailing(): HTMLElement[] {
    return [createAccessory()];
  }
}

export class SUrlFieldElement extends ExtensionFieldElement {
  static readonly spec = URL_FIELD_SPEC;

  protected createControl(): FieldControl {
    return createInput("text", "url");
  }

  protected createTrailing(): HTMLElement[] {
    return [createAccessory()];
  }
}

export class SPhoneFieldElement extends ExtensionFieldElement {
  static readonly spec = PHONE_FIELD_SPEC;

  protected createControl(): FieldControl {
    return createInput("tel");
  }

  protected createTrailing(): HTMLElement[] {
    return [createAccessory()];
  }
}

/** Collects SMS marketing consent, so the phone number is the only part that differs from `s-phone-field`. */
export class SConsentPhoneFieldElement extends ExtensionFieldElement {
  static readonly spec = CONSENT_PHONE_FIELD_SPEC;

  protected createControl(): FieldControl {
    return createInput("tel");
  }

  protected createTrailing(): HTMLElement[] {
    return [createAccessory()];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const policy = readText(this.readOwn("policy"));
    if (policy === undefined) delete this.dataset.policy;
    else this.dataset.policy = policy;
  }
}

const TEXT_AREA_STYLES = `
  ${FIELD_STYLES}
  .frame { align-items: stretch; }
  .entry { align-items: stretch; }
  textarea.control { resize: vertical; display: block; min-block-size: 0; }
`;

export class STextAreaElement extends ExtensionFieldElement {
  static readonly spec = TEXT_AREA_SPEC;
  static readonly styles = TEXT_AREA_STYLES;

  protected createControl(): FieldControl {
    return document.createElement("textarea");
  }

  protected isLabelFloated(): boolean {
    return true;
  }

  protected renderControl(control: FieldControl): void {
    super.renderControl(control);
    if (control instanceof HTMLTextAreaElement) {
      const rows = this.getPropValue("rows");
      control.rows = typeof rows === "number" && rows >= 1 ? Math.floor(rows) : 2;
    }
  }
}

const STEPPER_STYLES = `
  ${FIELD_STYLES}
  .stepper { flex-shrink: 0; display: flex; align-items: center; margin-inline-end: var(--ext-space-small-200); }
  .stepper[hidden] { display: none; }
  .step { display: flex; align-items: center; justify-content: center; box-sizing: border-box; inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); margin: 0; padding: 0; border: 0; border-radius: var(--ext-radius-small); background: none; color: var(--ext-color-field-label); cursor: pointer; }
  .step:disabled { opacity: var(--ext-state-disabled-opacity); cursor: default; }
  .step svg { display: block; inline-size: 100%; block-size: 100%; fill: currentColor; }
`;

/** A field whose value is a number written as text: arrow keys step it, and a limit stops the step. */
abstract class SteppedFieldElement extends ExtensionFieldElement {
  protected stepBy(direction: 1 | -1): void {
    if (this.readOwn("disabled") === true || this.readOwn("readOnly") === true) return;
    const control = queryRequired<HTMLInputElement>(this.requireRoot(), ".control");
    const next = stepNumberText(control.value, direction, this.readLimits());
    if (next === control.value) return;
    this.writeControlValue(control, next);
    control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    this.emit("change");
  }

  protected canStep(direction: 1 | -1, text: string): boolean {
    return canStepNumber(text, direction, this.readLimits());
  }

  protected areArrowKeysOn(): boolean {
    return true;
  }

  protected handleArrowKey(event: KeyboardEvent): void {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (!this.areArrowKeysOn()) return;
    event.preventDefault();
    this.stepBy(event.key === "ArrowUp" ? 1 : -1);
  }

  protected readLimits(): StepLimits {
    const step = this.readOwn("step");
    const min = this.readOwn("min");
    const max = this.readOwn("max");
    return {
      step: typeof step === "number" && step > 0 ? step : 1,
      ...(typeof min === "number" ? { min } : {}),
      ...(typeof max === "number" ? { max } : {}),
    };
  }

  private requireRoot(): ShadowRoot {
    if (!this.shadowRoot) throw new Error(`<${this.localName}> has no shadow root`);
    return this.shadowRoot;
  }
}

export class SMoneyFieldElement extends SteppedFieldElement {
  static readonly spec = MONEY_FIELD_SPEC;

  protected createControl(): FieldControl {
    const input = createInput("text", "decimal");
    input.addEventListener("keydown", (event) => this.handleArrowKey(event));
    return input;
  }
}

export class SNumberFieldElement extends SteppedFieldElement {
  static readonly spec = NUMBER_FIELD_SPEC;
  static readonly styles = STEPPER_STYLES;

  get prefix(): string {
    return readText(this.getPropValue("prefix")) ?? "";
  }

  set prefix(value: string | null) {
    this.setPropValue("prefix", value);
  }

  /** `inputMode` is a native property of every element, so the base class skips it as it does `prefix`. */
  get inputMode(): string {
    return readText(this.getPropValue("inputMode")) ?? "";
  }

  set inputMode(value: string) {
    this.setPropValue("inputMode", value);
  }

  protected createControl(): FieldControl {
    const input = createInput("text", "decimal");
    input.addEventListener("keydown", (event) => this.handleArrowKey(event));
    return input;
  }

  protected createTrailing(): HTMLElement[] {
    const decrease = this.createStepButton("decrease", "Decrease", "minus", -1);
    const increase = this.createStepButton("increase", "Increase", "plus", 1);
    const stepper = createElementWith("div", "stepper", decrease, increase);
    stepper.hidden = true;
    return [createAccessory(), stepper];
  }

  protected areArrowKeysOn(): boolean {
    return this.getPropValue("controls") !== "none";
  }

  protected renderControl(control: FieldControl): void {
    super.renderControl(control);
    const inputMode = this.getPropValue("inputMode");
    control.setAttribute("inputmode", inputMode === "numeric" ? "numeric" : "decimal");
  }

  protected renderChrome(root: ShadowRoot, control: FieldControl): void {
    super.renderChrome(root, control);
    const stepper = queryRequired(root, ".stepper");
    stepper.hidden = this.getPropValue("controls") === "none";
    const isFrozen = control.disabled || this.readOwn("readOnly") === true;
    queryRequired<HTMLButtonElement>(root, ".decrease").disabled = isFrozen || !this.canStep(-1, control.value);
    queryRequired<HTMLButtonElement>(root, ".increase").disabled = isFrozen || !this.canStep(1, control.value);
  }

  private createStepButton(className: string, label: string, iconName: string, direction: 1 | -1): HTMLButtonElement {
    const button = createElementWith("button", `step ${className}`) as HTMLButtonElement;
    button.type = "button";
    button.tabIndex = -1;
    button.setAttribute("aria-label", label);
    const drawing = drawFieldIcon(iconName);
    if (drawing) button.append(drawing);
    // Keep focus in the field, so the label stays up and the keyboard carries on where it was.
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", () => this.stepBy(direction));
    return button;
  }
}

export const TEXT_FIELD_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  SConsentPhoneFieldElement,
  SEmailFieldElement,
  SMoneyFieldElement,
  SNumberFieldElement,
  SPasswordFieldElement,
  SPhoneFieldElement,
  STextAreaElement,
  STextFieldElement,
  SUrlFieldElement,
];
