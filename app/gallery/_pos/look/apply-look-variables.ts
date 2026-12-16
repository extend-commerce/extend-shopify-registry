import { type LookMode, POS_LOOK_TOKENS, toCssVariables } from "./pos-look-tokens";

/** Puts every look token on an element as a CSS variable, in the colours of the chosen mode. The preview root calls it once per mode. */
export function applyLookVariables(target: HTMLElement, mode: LookMode = "light"): void {
  for (const [name, value] of Object.entries(toCssVariables(POS_LOOK_TOKENS, mode))) target.style.setProperty(name, value);
}
