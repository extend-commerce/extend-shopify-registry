import { createElementWith, queryRequired, showOptionalText } from "./form-dom";

export const REQUIRED_HINT = " (required)";

/** The look every text-like field shares: Shopify's grey filled box with a small label above the value. */
export const FIELD_STYLES = `
  :host { display: block; font-family: var(--pos-font-family); color: var(--pos-color-text); line-height: var(--pos-font-line-height); }
  .frame { display: flex; align-items: center; gap: var(--pos-space-small); box-sizing: border-box; min-block-size: var(--pos-size-field-height); padding-inline: var(--pos-size-field-padding-inline); background: var(--pos-color-field-fill); border: var(--pos-size-field-border) solid var(--pos-color-border); border-radius: var(--pos-radius-field); cursor: text; }
  .frame:focus-within { border-color: var(--pos-color-field-focus-border); }
  :host([data-invalid]) .frame { border-color: var(--pos-color-field-error-border); }
  :host([data-disabled]) .frame { opacity: var(--pos-state-disabled-opacity); cursor: default; }
  .body { flex: 1; min-inline-size: 0; display: flex; flex-direction: column; justify-content: center; }
  .label { display: block; font-size: var(--pos-font-size-field-label); color: var(--pos-color-field-label); white-space: pre; overflow: hidden; text-overflow: ellipsis; }
  .hint { color: var(--pos-color-text-hint); }
  .control { display: block; box-sizing: border-box; inline-size: 100%; min-inline-size: 0; margin: 0; padding: 0; border: 0; border-radius: 0; background: none; outline: none; font: inherit; font-size: var(--pos-font-size-body); line-height: var(--pos-font-line-height); color: var(--pos-color-text); }
  .control::placeholder { color: var(--pos-color-field-placeholder); opacity: 1; }
  .details, .error { margin-block-start: var(--pos-space-small-200); padding-inline: var(--pos-size-field-padding-inline); font-size: var(--pos-font-size-small); }
  .details { color: var(--pos-color-field-details); }
  .error { color: var(--pos-color-critical-text); }
`;

export interface FieldChrome {
  readonly label: unknown;
  readonly isRequired: boolean;
  readonly details: unknown;
  readonly error: unknown;
}

/** The frame with its body, followed by the details and error lines. Pass the controls in `bodyChildren`. */
export function createFieldFrame(bodyChildren: readonly Node[], trailing: readonly Node[] = []): HTMLElement[] {
  const label = createElementWith("label", "label", createElementWith("span", "label-text"), createElementWith("span", "hint"));
  return [
    createElementWith("div", "frame", createElementWith("div", "body", label, ...bodyChildren), ...trailing),
    createElementWith("div", "details"),
    createElementWith("div", "error"),
  ];
}

/** Brings label, required hint, details and error in line with the properties. */
export function updateFieldChrome(root: ShadowRoot, { label, isRequired, details, error }: FieldChrome): void {
  const labelElement = queryRequired(root, ".label");
  showOptionalText(queryRequired(labelElement, ".label-text"), label);
  queryRequired(labelElement, ".hint").textContent = isRequired && typeof label === "string" && label !== "" ? REQUIRED_HINT : "";
  labelElement.hidden = typeof label !== "string" || label === "";
  showOptionalText(queryRequired(root, ".details"), details);
  showOptionalText(queryRequired(root, ".error"), error);
}
