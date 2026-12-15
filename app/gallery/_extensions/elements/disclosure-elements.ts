import { PosElement } from "../../_pos/elements/pos-element";
import { isOn } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { ANNOUNCEMENT_SPEC, DETAILS_SPEC, SUMMARY_SPEC } from "./overlay-specs";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { createPolarisIcon } from "./polaris-icon";
import { createResponsiveStyle } from "./responsive-style";

type ToggleState = "open" | "closed";

function createToggleEvent(name: "toggle" | "aftertoggle", oldState: ToggleState, newState: ToggleState): Event {
  return Object.assign(new Event(name), { oldState, newState });
}

function readToggleDelay(element: HTMLElement, isAnimated: boolean): number {
  if (!isAnimated) return 0;
  const milliseconds = Number.parseFloat(getComputedStyle(element).getPropertyValue("--ext-motion-fast"));
  return Number.isFinite(milliseconds) ? milliseconds : 0;
}

const DETAILS_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .toggle { display: flex; align-items: center; justify-content: space-between; gap: var(--ext-space-small); inline-size: 100%; margin: 0; padding: var(--ext-space-small-200) 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  .toggle:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); }
  .chevron { display: inline-flex; flex-shrink: 0; inline-size: var(--ext-size-icon-small); block-size: var(--ext-size-icon-small); transition: transform var(--ext-motion-fast); }
  .chevron svg { inline-size: 100%; block-size: 100%; fill: currentColor; }
  :host([data-open]) .chevron { transform: rotate(180deg); }
  :host([data-transition="none"]) .chevron { transition: none; }
  .body { padding-block-end: var(--ext-space-small-200); }
`;

/**
 * An open and close section. Its first `s-summary` child is the toggle row and the rest is the body. `open` sets the state
 * whenever it changes, `defaultOpen` sets the first one, and a click toggles it. `toggle` fires at once and `aftertoggle` once the motion is over.
 */
export class SDetailsElement extends ExtensionElement {
  static readonly spec = DETAILS_SPEC;
  static readonly styles = DETAILS_STYLES;

  #isOpen = false;
  #lastOpenProp: boolean | undefined;
  #isStarted = false;
  #afterTimer: ReturnType<typeof setTimeout> | undefined;

  get isOpen(): boolean {
    return this.#isOpen;
  }

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle());
    const toggle = createElementWith("button", "toggle", createElementWith("span", "summary", createSlot("summary")), createElementWith("span", "chevron"));
    toggle.setAttribute("type", "button");
    toggle.addEventListener("click", () => this.setOpen(!this.#isOpen));
    const icon = createPolarisIcon("chevron-down");
    if (icon) queryRequired(toggle, ".chevron").append(icon);
    root.append(toggle, createElementWith("div", "body", createSlot()));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.startState();
    const openProp = this.getPropValue("open");
    if (typeof openProp === "boolean" && openProp !== this.#lastOpenProp) {
      this.#lastOpenProp = openProp;
      this.setOpen(openProp);
    }
    for (const child of this.children) if (child.localName === "s-summary") child.setAttribute("slot", "summary");
    this.dataset.transition = this.getPropValue("toggleTransition") === "none" ? "none" : "auto";
    this.toggleAttribute("data-open", this.#isOpen);
    queryRequired(root, ".toggle").setAttribute("aria-expanded", String(this.#isOpen));
    queryRequired(root, ".body").hidden = !this.#isOpen;
  }

  private startState(): void {
    if (this.#isStarted) return;
    this.#isStarted = true;
    this.#isOpen = isOn(this.getPropValue("defaultOpen")) || this.getPropValue("open") === true;
    this.#lastOpenProp = typeof this.getPropValue("open") === "boolean" ? Boolean(this.getPropValue("open")) : undefined;
  }

  private setOpen(next: boolean): void {
    if (next === this.#isOpen) return;
    const oldState: ToggleState = this.#isOpen ? "open" : "closed";
    const newState: ToggleState = next ? "open" : "closed";
    this.#isOpen = next;
    this.dispatchEvent(createToggleEvent("toggle", oldState, newState));
    clearTimeout(this.#afterTimer);
    const delay = readToggleDelay(this, this.getPropValue("toggleTransition") !== "none");
    this.#afterTimer = setTimeout(() => this.dispatchEvent(createToggleEvent("aftertoggle", oldState, newState)), delay);
    this.requestUpdate();
  }
}

const SUMMARY_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; font-weight: var(--ext-font-weight-strong); }
`;

export class SSummaryElement extends ExtensionElement {
  static readonly spec = SUMMARY_SPEC;
  static readonly styles = SUMMARY_STYLES;
}

const ANNOUNCEMENT_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  :host([data-dismissed]) { display: none; }
  .announcement { display: flex; align-items: flex-start; gap: var(--ext-space-small); padding: var(--ext-space-small-100) var(--ext-space-base); border: var(--ext-size-border-base) solid var(--ext-color-banner-border); border-radius: var(--ext-radius-banner); background: var(--ext-color-banner-fill); }
  .content { flex: 1; min-inline-size: 0; }
  .dismiss { display: inline-flex; flex-shrink: 0; margin: 0; padding: 0; border: 0; border-radius: var(--ext-radius-max); background: none; color: inherit; cursor: pointer; }
  .dismiss svg { inline-size: var(--ext-size-announcement-close); block-size: var(--ext-size-announcement-close); fill: currentColor; }
  .dismiss:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); }
`;

const DISMISS_LABEL = "Dismiss";

/** A notice that a customer can close. `dismiss()` and the close button fire `dismiss`, then `toggle`, and hide it. */
export class SAnnouncementElement extends ExtensionElement {
  static readonly spec = ANNOUNCEMENT_SPEC;
  static readonly styles = ANNOUNCEMENT_STYLES;

  #afterTimer: ReturnType<typeof setTimeout> | undefined;

  dismiss(): void {
    if (this.hasAttribute("data-dismissed")) return;
    this.dispatchEvent(new Event("dismiss"));
    this.setAttribute("data-dismissed", "");
    this.dispatchEvent(createToggleEvent("toggle", "open", "closed"));
    clearTimeout(this.#afterTimer);
    this.#afterTimer = setTimeout(() => this.dispatchEvent(createToggleEvent("aftertoggle", "open", "closed")), readToggleDelay(this, true));
  }

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle());
    const dismiss = createElementWith("button", "dismiss");
    dismiss.setAttribute("type", "button");
    dismiss.setAttribute("aria-label", DISMISS_LABEL);
    const icon = createPolarisIcon("x");
    if (icon) dismiss.append(icon);
    dismiss.addEventListener("click", () => this.dismiss());
    root.append(createElementWith("div", "announcement", createElementWith("div", "content", createSlot()), dismiss));
  }
}

export const DISCLOSURE_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SDetailsElement, SSummaryElement, SAnnouncementElement];
