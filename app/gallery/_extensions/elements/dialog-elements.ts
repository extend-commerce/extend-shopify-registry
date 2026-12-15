import { PosElement } from "../../_pos/elements/pos-element";
import { isOn, readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, hasAssignedContent, queryRequired } from "../../_pos/elements/shadow-dom";
import { MODAL_SPEC, SHEET_SPEC } from "./overlay-specs";
import { EXTENSION_BASE_STYLES } from "./extension-element";
import { OverlayElement } from "./overlay-element";
import { createPolarisIcon } from "./polaris-icon";

const CLOSE_LABEL = "Close";

/** The scrim, the card, its header, content and footer. A sheet restyles the same parts, so the two share this. */
export const DIALOG_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { position: fixed; inset: 0; z-index: var(--ext-layer-overlay); display: block; visibility: hidden; opacity: 0; pointer-events: none; transition: opacity var(--ext-motion-fast), visibility var(--ext-motion-fast); }
  :host([data-open]) { visibility: visible; opacity: 1; }
  .scrim { position: absolute; inset: 0; background: var(--ext-color-scrim-translucent); pointer-events: auto; }
  .frame { position: absolute; inset: 0; display: grid; place-items: center; padding: var(--ext-size-overlay-margin); pointer-events: none; }
  .card { display: flex; flex-direction: column; box-sizing: border-box; inline-size: var(--ext-size-modal-base); max-inline-size: 100%; max-block-size: 100%; overflow: hidden; border-radius: var(--ext-radius-large); background: var(--ext-color-surface); box-shadow: 0 var(--ext-space-small-200) var(--ext-space-large-200) var(--ext-color-overlay-shadow); pointer-events: auto; }
  .card:focus { outline: none; }
  :host([data-size="small-100"]) .card { inline-size: var(--ext-size-modal-small-100); }
  :host([data-size="small"]) .card { inline-size: var(--ext-size-modal-small); }
  :host([data-size="large"]) .card { inline-size: var(--ext-size-modal-large); }
  :host([data-size="large-100"]) .card { inline-size: var(--ext-size-modal-large-100); }
  :host([data-size="max"]) .card { inline-size: 100%; block-size: 100%; }
  .header { display: flex; align-items: center; justify-content: space-between; gap: var(--ext-space-small); flex-shrink: 0; padding: var(--ext-space-base) var(--ext-space-base) 0; }
  .title { margin: 0; font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); line-height: var(--ext-font-line-height); }
  .close { display: inline-flex; flex-shrink: 0; margin: 0 0 0 auto; padding: var(--ext-space-small-300); border: 0; border-radius: var(--ext-radius-max); background: none; color: inherit; cursor: pointer; }
  .close svg { inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); fill: currentColor; }
  .close:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); }
  .content { flex: 1; min-block-size: 0; overflow: auto; padding: var(--ext-space-base); }
  :host([data-padding="none"]) .content { padding: 0; }
  .footer { display: flex; flex-wrap: wrap; flex-shrink: 0; justify-content: flex-end; gap: var(--ext-space-small); padding: var(--ext-space-base); }
  .footer[hidden] { display: none; }
  :host(s-sheet) .frame { place-items: end center; padding: 0; }
  :host(s-sheet) .card { inline-size: min(100%, var(--ext-size-sheet-width)); max-block-size: 90%; border-end-start-radius: 0; border-end-end-radius: 0; transform: translateY(100%); transition: transform var(--ext-motion-fast); }
  :host(s-sheet[data-open]) .card { transform: none; }
`;

function createCloseButton(label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.className = "close";
  button.type = "button";
  button.setAttribute("aria-label", label);
  const icon = createPolarisIcon("x");
  if (icon) button.append(icon);
  return button;
}

/**
 * The shell of a modal and a sheet. It opens by command, by method and by `defaultOpen`, covers the frame with a
 * translucent scrim, keeps Tab inside the card, and closes on Escape, on the close button and on a click on the scrim.
 */
abstract class DialogElement extends OverlayElement {
  static readonly styles: string = DIALOG_STYLES;

  #isDefaultApplied = false;
  readonly #onFocusIn = (event: FocusEvent): void => this.pullFocusBack(event);

  protected buildContent(root: ShadowRoot): void {
    super.buildContent(root);
    const scrim = createElementWith("div", "scrim");
    scrim.addEventListener("click", () => this.hideOverlay());
    const close = createCloseButton(CLOSE_LABEL);
    close.addEventListener("click", () => this.hideOverlay());
    const title = createElementWith("h2", "title");
    title.id = "title";
    const secondary = createSlot("secondary-actions");
    const primary = createSlot("primary-action");
    for (const slot of [secondary, primary]) slot.addEventListener("slotchange", () => this.requestUpdate());
    const card = createElementWith(
      "div",
      "card",
      createElementWith("div", "header", title, close),
      createElementWith("div", "content", createSlot()),
      createElementWith("div", "footer", secondary, primary),
    );
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.tabIndex = -1;
    root.append(scrim, createElementWith("div", "frame", card));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const heading = readText(this.readOwn("heading"));
    const label = readText(this.readOwn("accessibilityLabel"));
    const title = queryRequired(root, ".title");
    title.textContent = heading ?? "";
    title.hidden = heading === undefined;
    const card = queryRequired(root, ".card");
    if (label !== undefined) card.setAttribute("aria-label", label);
    else card.removeAttribute("aria-label");
    if (heading !== undefined && label === undefined) card.setAttribute("aria-labelledby", "title");
    else card.removeAttribute("aria-labelledby");
    const size = this.readOwn("size");
    if (typeof size === "string") this.dataset.size = size;
    else delete this.dataset.size;
    const padding = this.readOwn("padding");
    if (padding === "none") this.dataset.padding = "none";
    else delete this.dataset.padding;
    const hasActions = ["primary-action", "secondary-actions"].some((name) => hasAssignedContent(queryRequired<HTMLSlotElement>(root, `slot[name=${name}]`)));
    queryRequired(root, ".footer").hidden = !hasActions;
    this.openByDefault();
  }

  protected readFocusContainer(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>(".card") ?? null;
  }

  protected shouldTrapFocus(): boolean {
    return true;
  }

  protected didShow(): void {
    document.addEventListener("focusin", this.#onFocusIn);
    this.moveFocusIn();
  }

  protected didHide(): void {
    document.removeEventListener("focusin", this.#onFocusIn);
  }

  private openByDefault(): void {
    if (this.#isDefaultApplied) return;
    this.#isDefaultApplied = true;
    if (isOn(this.readOwn("defaultOpen"))) this.showOverlay();
  }

  // The card is the only place focus may be while a modal is open, so a focus that lands outside is pulled back in. Only the topmost modal does it, or two open modals would pull focus back and forth.
  private pullFocusBack(event: FocusEvent): void {
    if (!this.isOpen || !this.isTopmost || event.composedPath().includes(this)) return;
    this.moveFocusIn();
  }
}

export class SModalElement extends DialogElement {
  static readonly spec = MODAL_SPEC;
}

export class SSheetElement extends DialogElement {
  static readonly spec = SHEET_SPEC;
}

export const DIALOG_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SModalElement, SSheetElement];
