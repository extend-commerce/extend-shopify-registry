import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { isOn } from "./prop-readers";
import { createElementWith, createSlot } from "./shadow-dom";
import { ID_PROP } from "./shared-specs";

const CLICKABLE_STYLES = `
  :host { position: relative; display: block; border-radius: var(--pos-radius-box); cursor: pointer; }
  :host([data-pressed]) .press { opacity: 1; }
  :host(:focus-visible) { outline: var(--pos-state-focus-width) solid var(--pos-color-action); outline-offset: var(--pos-state-focus-width); }
  .press-layer { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; }
  .press { position: absolute; inset: 0; background: var(--pos-color-pressed-fill); mix-blend-mode: multiply; opacity: 0; transition: opacity var(--pos-motion-fast); }
  .touch { position: absolute; inline-size: var(--pos-size-touch-circle); block-size: var(--pos-size-touch-circle); margin: calc(var(--pos-size-touch-circle) / -2) 0 0 calc(var(--pos-size-touch-circle) / -2); border-radius: var(--pos-radius-pill); background: var(--pos-color-touch-circle); opacity: 0; inset-inline-start: var(--touch-x, 50%); inset-block-start: var(--touch-y, 50%); transition: opacity var(--pos-motion-fast); }
  :host([data-pressed]) .touch { opacity: 1; }
`;

const ACTIVATION_KEYS = ["Enter", " "];

/** Makes any content tappable. Pressing it shades the content and shows the touch circle, as Shopify's image does. */
export class SClickableElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-clickable",
    props: { ...ID_PROP, disabled: { type: "boolean" } },
    events: ["click"],
    slots: [],
  };

  static readonly styles = CLICKABLE_STYLES;

  connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("role", "button");
  }

  protected buildContent(root: ShadowRoot): void {
    const touch = createElementWith("span", "touch");
    root.append(createSlot(), createElementWith("span", "press-layer", createElementWith("span", "press"), touch));
    this.addEventListener("pointerdown", (event) => this.press(event, touch));
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) this.addEventListener(type, () => this.removeAttribute("data-pressed"));
    this.addEventListener("click", (event) => this.blockWhenDisabled(event));
    this.addEventListener("keydown", (event) => this.activateFromKeyboard(event));
  }

  protected renderContent(): void {
    const isDisabled = isOn(this.getPropValue("disabled"));
    this.toggleAttribute("aria-disabled", isDisabled);
    this.tabIndex = isDisabled ? -1 : 0;
    this.style.pointerEvents = isDisabled ? "none" : "";
    this.style.opacity = isDisabled ? "var(--pos-state-disabled-opacity)" : "";
  }

  private press(event: PointerEvent, touch: HTMLElement): void {
    if (isOn(this.getPropValue("disabled"))) return;
    const bounds = this.getBoundingClientRect();
    touch.style.setProperty("--touch-x", `${event.clientX - bounds.left}px`);
    touch.style.setProperty("--touch-y", `${event.clientY - bounds.top}px`);
    this.setAttribute("data-pressed", "");
  }

  private blockWhenDisabled(event: Event): void {
    if (!isOn(this.getPropValue("disabled"))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  private activateFromKeyboard(event: KeyboardEvent): void {
    if (event.target !== this || !ACTIVATION_KEYS.includes(event.key)) return;
    event.preventDefault();
    this.click();
  }
}
