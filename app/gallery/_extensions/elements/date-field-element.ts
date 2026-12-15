import type { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, queryRequired } from "../../_pos/elements/shadow-dom";
import { isDateAllowed, readIsoDate, type DateConstraints } from "./date-rules";
import { drawFieldIcon } from "./field-icons";
import { DATE_FIELD_SPEC } from "./form-element-specs";
import { ExtensionFieldElement, FIELD_STYLES, type FieldControl } from "./form-field-base";

const DATE_FIELD_STYLES = `
  ${FIELD_STYLES}
  :host { position: relative; }
  .calendar { flex-shrink: 0; display: flex; align-items: center; justify-content: center; inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); margin: 0 var(--ext-size-field-padding-inline) 0 0; padding: 0; border: 0; border-radius: var(--ext-radius-small); background: none; color: var(--ext-color-field-label); cursor: pointer; }
  .calendar svg { display: block; inline-size: 100%; block-size: 100%; fill: currentColor; }
  .calendar:disabled { cursor: default; }
  .popover { position: absolute; z-index: 1; inset-block-start: 100%; inset-inline-start: 0; box-sizing: border-box; inline-size: 100%; max-inline-size: calc(var(--ext-size-calendar-day-width) * 8 + var(--ext-space-base) * 2); margin-block-start: var(--ext-space-small-200); padding: var(--ext-space-base); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-base); background: var(--ext-color-surface); }
  .popover[hidden] { display: none; }
`;

const PICKER_PROPS = ["allow", "disallow", "allowDays", "disallowDays", "disabled"] as const;

/** A text field for a date, with a calendar that opens from its button. The value is `YYYY-MM-DD`, typed or picked. */
export class SDateFieldElement extends ExtensionFieldElement {
  static readonly spec = DATE_FIELD_SPEC;
  static readonly styles = DATE_FIELD_STYLES;

  #isOpen = false;
  readonly #closeOnOutsidePress = (event: Event): void => {
    if (!event.composedPath().includes(this)) this.close();
  };

  disconnectedCallback(): void {
    document.removeEventListener("pointerdown", this.#closeOnOutsidePress);
  }

  protected createControl(): FieldControl {
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "numeric";
    input.addEventListener("keydown", (event) => this.handleControlKey(event));
    return input;
  }

  protected createTrailing(): HTMLElement[] {
    const button = createElementWith("button", "calendar") as HTMLButtonElement;
    button.type = "button";
    button.setAttribute("aria-label", "Open calendar");
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "popover");
    const drawing = drawFieldIcon("calendar");
    if (drawing) button.append(drawing);
    // Keep focus in the field when the button is pressed, so the label stays up.
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", () => (this.#isOpen ? this.close() : this.open()));
    return [button];
  }

  protected buildContent(root: ShadowRoot): void {
    super.buildContent(root);
    const picker = document.createElement("s-date-picker");
    const popover = createElementWith("div", "popover", picker);
    popover.id = "popover";
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", "Calendar");
    popover.hidden = true;
    // The picker's own events stop here: the field fires its own, with the field as target.
    popover.addEventListener("input", (event) => event.stopPropagation());
    popover.addEventListener("change", (event) => {
      event.stopPropagation();
      this.pickFromCalendar(picker);
    });
    popover.addEventListener("viewchange", (event) => {
      event.stopPropagation();
      this.setPropValue("view", Reflect.get(picker, "view"));
      this.emit("viewchange");
    });
    popover.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      this.close();
      this.focusControl();
    });
    root.append(popover);
  }

  /** A date the buyer typed that does not exist or cannot be picked is reported after `change`, once, when they finish editing. */
  protected afterChange(): void {
    const text = readText(this.getPropValue("value")) ?? "";
    if (text === "") return;
    const date = readIsoDate(text);
    if (date === undefined || !isDateAllowed(date, this.readConstraints())) this.emit("invalid");
  }

  protected renderChrome(root: ShadowRoot, control: FieldControl): void {
    super.renderChrome(root, control);
    const picker = queryRequired(root, "s-date-picker");
    const date = readIsoDate(control.value) ?? "";
    Reflect.set(picker, "value", date);
    for (const name of PICKER_PROPS) Reflect.set(picker, name, this.readOwn(name));
    queryRequired(root, ".popover").hidden = !this.#isOpen;
    const button = queryRequired<HTMLButtonElement>(root, ".calendar");
    button.disabled = control.disabled || this.readOwn("readOnly") === true;
    button.setAttribute("aria-expanded", String(this.#isOpen));
  }

  private readConstraints(): DateConstraints {
    return {
      allow: readText(this.readOwn("allow")) ?? "",
      disallow: readText(this.readOwn("disallow")) ?? "",
      allowDays: readText(this.readOwn("allowDays")) ?? "",
      disallowDays: readText(this.readOwn("disallowDays")) ?? "",
    };
  }

  private open(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const picker = queryRequired(root, "s-date-picker");
    const view = readText(this.readOwn("view")) ?? readText(this.readOwn("defaultView"));
    Reflect.set(picker, "view", view);
    this.#isOpen = true;
    document.addEventListener("pointerdown", this.#closeOnOutsidePress);
    this.requestUpdate();
  }

  private close(): void {
    if (!this.#isOpen) return;
    this.#isOpen = false;
    document.removeEventListener("pointerdown", this.#closeOnOutsidePress);
    this.requestUpdate();
  }

  private focusControl(): void {
    this.shadowRoot?.querySelector<HTMLElement>(".control")?.focus();
  }

  private pickFromCalendar(picker: HTMLElement): void {
    const root = this.shadowRoot;
    if (!root) return;
    const control = queryRequired<HTMLInputElement>(root, ".control");
    this.writeControlValue(control, readText(Reflect.get(picker, "value")) ?? "");
    control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    this.emit("change");
    this.close();
    this.focusControl();
  }

  private handleControlKey(event: KeyboardEvent): void {
    if (event.key === "Escape" && this.#isOpen) {
      event.stopPropagation();
      this.close();
    }
    if (event.key === "ArrowDown" && event.altKey) {
      event.preventDefault();
      this.open();
    }
  }
}

export const DATE_FIELD_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SDateFieldElement];
