import type { ElementSpec } from "./element-spec";
import { createElementWith, queryRequired } from "./form-dom";
import { createFieldFrame, FIELD_STYLES, updateFieldChrome } from "./form-field-frame";
import { PICKER_DISMISS_EVENT, PickerBase } from "./form-picker-base";
import { DISABLED_PROP, FIELD_EVENTS, FIELD_TEXT_PROPS, VALUE_PROP } from "./form-specs";
import { readText } from "./form-text-field-base";
import { formatClockTime, formatLongDate, parseIsoDate, parseTimeValue } from "./form-values";
import { PosElement } from "./pos-element";
import { ID_PROP } from "./shared-specs";

const PICKER_FIELD_STYLES = `
  ${FIELD_STYLES}
  :host { position: relative; }
  .frame { cursor: pointer; }
  .control { text-align: start; cursor: inherit; min-block-size: calc(var(--pos-font-size-body) * var(--pos-font-line-height)); }
  .popover { position: absolute; inset-block-start: 100%; inset-inline-start: 0; z-index: 10; margin-block-start: var(--pos-space-small); }
`;

const PICKER_FIELD_PROPS = {
  ...ID_PROP,
  disabled: DISABLED_PROP,
  value: VALUE_PROP,
  ...FIELD_TEXT_PROPS,
} as const;

/**
 * A field that shows its value as text and opens a picker in a popover when it is pressed. The picker is the
 * same element a template can use alone, so the calendar and the wheels look the same in both places.
 */
abstract class PickerFieldBase extends PosElement {
  static readonly styles: string = PICKER_FIELD_STYLES;

  #picker: PickerBase | undefined;

  protected abstract pickerTag(): string;
  /** The text to show for a value, or an empty string when the value is not valid. */
  protected abstract formatValue(value: string): string;

  protected buildContent(root: ShadowRoot): void {
    const control = createElementWith("button", "control");
    control.type = "button";
    control.setAttribute("aria-haspopup", "dialog");
    control.addEventListener("click", () => this.#toggle());
    const popover = createElementWith("div", "popover");
    popover.hidden = true;
    popover.addEventListener("input", (event) => {
      event.stopPropagation();
      this.#copyPickerValue();
      this.emit("input");
    });
    popover.addEventListener("change", (event) => {
      event.stopPropagation();
      this.emit("change");
    });
    popover.addEventListener(PICKER_DISMISS_EVENT, (event) => {
      event.stopPropagation();
      this.#closePopover();
    });
    root.append(...createFieldFrame([control]), popover);
    root.querySelector(".label")?.addEventListener("click", () => control.focus());
  }

  protected renderContent(root: ShadowRoot): void {
    const { label, details, error, disabled } = this.getPropValues();
    const control = queryRequired<HTMLButtonElement>(root, ".control");
    control.textContent = this.formatValue(readText(this.getPropValue("value")));
    control.disabled = disabled === true;
    this.toggleAttribute("data-invalid", readText(error) !== "");
    this.toggleAttribute("data-disabled", disabled === true);
    updateFieldChrome(root, { label, isRequired: false, details, error });
  }

  disconnectedCallback(): void {
    document.removeEventListener("pointerdown", this.#closeOnOutsidePress);
  }

  #toggle(): void {
    if (this.getPropValue("disabled") === true) return;
    if (this.#picker?.isOpen()) this.#picker.dismiss("ok");
    else this.#openPopover();
  }

  #openPopover(): void {
    const picker = this.#ensurePicker();
    picker.setValue(readText(this.getPropValue("value")));
    picker.show();
    queryRequired(this.#readRoot(), ".popover").hidden = false;
    document.addEventListener("pointerdown", this.#closeOnOutsidePress);
  }

  #closePopover(): void {
    queryRequired(this.#readRoot(), ".popover").hidden = true;
    document.removeEventListener("pointerdown", this.#closeOnOutsidePress);
  }

  readonly #closeOnOutsidePress = (event: Event): void => {
    if (!event.composedPath().includes(this)) this.#picker?.dismiss("ok");
  };

  #ensurePicker(): PickerBase {
    if (this.#picker) return this.#picker;
    const picker = document.createElement(this.pickerTag());
    if (!(picker instanceof PickerBase)) throw new Error(`<${this.pickerTag()}> is not defined`);
    picker.setAttribute("data-embedded", "");
    queryRequired(this.#readRoot(), ".popover").append(picker);
    this.#picker = picker;
    return picker;
  }

  #copyPickerValue(): void {
    if (this.#picker) this.setPropValue("value", this.#picker.readValue());
  }

  #readRoot(): ShadowRoot {
    if (!this.shadowRoot) throw new Error(`<${this.localName}> has no shadow root`);
    return this.shadowRoot;
  }
}

export class SDateFieldElement extends PickerFieldBase {
  static readonly spec: ElementSpec = { tag: "s-date-field", props: PICKER_FIELD_PROPS, events: FIELD_EVENTS, slots: [] };

  protected pickerTag(): string {
    return "s-date-picker";
  }

  protected formatValue(value: string): string {
    const date = parseIsoDate(value);
    return date ? formatLongDate(date) : "";
  }
}

export class STimeFieldElement extends PickerFieldBase {
  static readonly spec: ElementSpec = { tag: "s-time-field", props: PICKER_FIELD_PROPS, events: FIELD_EVENTS, slots: [] };

  protected pickerTag(): string {
    return "s-time-picker";
  }

  protected formatValue(value: string): string {
    const time = parseTimeValue(value);
    return time ? formatClockTime(time) : "";
  }
}
