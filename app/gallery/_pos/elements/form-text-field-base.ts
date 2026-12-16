import { queryRequired } from "./form-dom";
import { createFieldFrame, FIELD_STYLES, updateFieldChrome } from "./form-field-frame";
import { PosElement } from "./pos-element";

export const CONTROL_ID = "control";

export type TextControl = HTMLInputElement | HTMLTextAreaElement;

export function readText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/**
 * The part that `s-text-field`, `s-email-field`, `s-text-area` and `s-search-field` share: a native control inside a
 * frame, a `value` property that follows what the user types, and `change` fired from the control's own change.
 * The control's `input`, `focus` and `blur` events are composed, so they reach the host with the host as target.
 * Its `change` is not composed, so it is fired again from here.
 */
export abstract class TextFieldBase extends PosElement {
  static readonly styles: string = FIELD_STYLES;

  protected abstract createControl(): TextControl;

  protected buildContent(root: ShadowRoot): void {
    const control = this.createControl();
    control.id = CONTROL_ID;
    control.classList.add("control");
    control.addEventListener("input", () => this.setPropValue("value", this.readTypedValue(control)));
    control.addEventListener("change", (event) => {
      event.stopPropagation();
      this.commitValue();
      this.emit("change");
    });
    root.append(...this.buildFrame(control));
    const frame = queryRequired(root, ".frame");
    frame.addEventListener("click", (event) => {
      if (event.target === frame || (event.target instanceof HTMLElement && event.target.classList.contains("body"))) control.focus();
    });
    root.querySelector<HTMLLabelElement>(".label")?.setAttribute("for", CONTROL_ID);
  }

  protected buildFrame(control: TextControl): HTMLElement[] {
    return createFieldFrame([control], this.createTrailing());
  }

  protected createTrailing(): Node[] {
    return [];
  }

  /** The text to store after the user typed. A subclass may clean the control's text first. */
  protected readTypedValue(control: TextControl): string {
    return control.value;
  }

  /** Runs when the user has finished editing, before `change` fires. */
  protected commitValue(): void {}

  protected renderContent(root: ShadowRoot): void {
    const { value, placeholder, maxLength, disabled, error } = this.getPropValues();
    const control = queryRequired<TextControl>(root, ".control");
    const text = readText(value);
    if (control.value !== text) control.value = text;
    control.placeholder = readText(placeholder);
    control.disabled = disabled === true;
    if (typeof maxLength === "number") control.maxLength = maxLength;
    else control.removeAttribute("maxlength");
    const hasError = readText(error) !== "";
    control.setAttribute("aria-invalid", String(hasError));
    this.toggleAttribute("data-invalid", hasError);
    this.toggleAttribute("data-disabled", disabled === true);
    this.renderChrome(root);
  }

  protected renderChrome(root: ShadowRoot): void {
    const { label, required, details, error } = this.getPropValues();
    updateFieldChrome(root, { label, isRequired: required === true, details, error });
  }
}
