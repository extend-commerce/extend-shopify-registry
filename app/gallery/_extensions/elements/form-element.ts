import type { PosElement } from "../../_pos/elements/pos-element";
import { FORM_SPEC } from "./form-element-specs";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";

const FORM_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
`;

// A textarea needs Enter for a new line and a select uses it to open, so neither submits.
const IMPLICIT_SUBMIT_TAGS: readonly string[] = [
  "s-text-field",
  "s-email-field",
  "s-password-field",
  "s-url-field",
  "s-number-field",
  "s-money-field",
  "s-phone-field",
  "s-consent-phone-field",
  "s-date-field",
];

/**
 * A group of fields that submit together. It fires `submit` when a submit button inside it is pressed, or when Enter
 * is pressed in a single-line field. `disabled` stops both, as the types say. The types give no reset event, so
 * there is none here.
 */
export class SFormElement extends ExtensionElement {
  static readonly spec = FORM_SPEC;
  static readonly styles = FORM_STYLES;

  constructor() {
    super();
    // Registered first, so it runs before an extension's own submit handler and can stop it.
    this.addEventListener("submit", (event) => {
      if (this.getPropValue("disabled") !== true) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    });
    this.addEventListener("keydown", (event) => this.submitOnEnter(event));
  }

  private submitOnEnter(event: KeyboardEvent): void {
    if (event.key !== "Enter" || event.isComposing || event.defaultPrevented) return;
    if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    if (!(event.target instanceof HTMLElement) || !IMPLICIT_SUBMIT_TAGS.includes(event.target.localName)) return;
    event.preventDefault();
    this.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
}

export const FORM_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SFormElement];
