import { toCssVariables } from "./pos-look-tokens";

/** Puts every look token on an element as a CSS variable. The preview root calls it once. */
export function applyLookVariables(target: HTMLElement): void {
  for (const [name, value] of Object.entries(toCssVariables())) target.style.setProperty(name, value);
}
