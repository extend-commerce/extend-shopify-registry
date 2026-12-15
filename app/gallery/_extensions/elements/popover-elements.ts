import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { collectTabbables, isComposedDescendant, readDeepActiveElement } from "./focus-order";
import { OverlayElement } from "./overlay-element";
import { placeBesideTrigger, type Rectangle } from "./overlay-placement";
import { createResponsiveStyle } from "./responsive-style";
import { MENU_SPEC, POPOVER_SPEC, TOOLTIP_SPEC } from "./overlay-specs";

const ANCHORED_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { position: fixed; z-index: var(--ext-layer-popover); display: block; box-sizing: border-box; visibility: hidden; opacity: 0; min-inline-size: var(--ext-size-popover-min); max-inline-size: min(var(--ext-size-popover-max), 100%); overflow: auto; padding: var(--ext-space-base); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-base); background: var(--ext-color-surface); box-shadow: 0 var(--ext-space-small-300) var(--ext-space-large) var(--ext-color-overlay-shadow); transition: opacity var(--ext-motion-fast), visibility var(--ext-motion-fast); }
  :host([data-open]) { visibility: visible; opacity: 1; }
  :host([data-side="below"]) { margin-block-start: var(--ext-space-small-200); }
  :host([data-side="above"]) { margin-block-end: var(--ext-space-small-200); }
  :host(:focus) { outline: none; }
  :host(s-menu) { min-inline-size: var(--ext-size-menu-min); padding: var(--ext-space-small-300) 0; --ext-color-action: transparent; --ext-color-on-action: var(--ext-color-text); --ext-color-secondary-fill: transparent; --ext-color-button-secondary-border: transparent; --ext-color-link: var(--ext-color-text); }
  ::slotted(*) { display: block; }
`;

function readViewport(): { readonly width: number; readonly height: number } {
  return { width: window.innerWidth, height: window.innerHeight };
}

function readCenterRectangle(): Rectangle {
  const viewport = readViewport();
  return { left: viewport.width / 2, top: viewport.height / 2, width: 0, height: 0 };
}

/**
 * A panel that opens beside its trigger and closes when a click lands outside it. It draws in the frame, below or
 * above the trigger, and keeps inside the frame's edges. Tab is not held inside, because a popover is not modal.
 */
abstract class AnchoredElement extends OverlayElement {
  static readonly styles: string = ANCHORED_STYLES;

  readonly #onOutsidePointer = (event: PointerEvent): void => this.hideOnOutsidePointer(event);
  readonly #onResize = (): void => this.place();

  protected buildContent(root: ShadowRoot): void {
    super.buildContent(root);
    const slot = document.createElement("slot");
    slot.addEventListener("slotchange", () => this.requestUpdate());
    root.append(slot);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.tabIndex = -1;
  }

  protected readFocusContainer(): HTMLElement {
    return this;
  }

  protected didShow(): void {
    this.place();
    document.addEventListener("pointerdown", this.#onOutsidePointer, true);
    window.addEventListener("resize", this.#onResize);
    const [first] = collectTabbables(this);
    first?.focus();
  }

  protected didHide(): void {
    document.removeEventListener("pointerdown", this.#onOutsidePointer, true);
    window.removeEventListener("resize", this.#onResize);
  }

  protected place(): void {
    const viewport = readViewport();
    const anchor = this.trigger?.getBoundingClientRect() ?? readCenterRectangle();
    const panel = this.getBoundingClientRect();
    const placement = placeBesideTrigger(anchor, { width: panel.width, height: panel.height }, viewport, { alignment: "start", prefer: "below" });
    this.dataset.side = placement.side;
    this.style.left = `${placement.left}px`;
    if (placement.side === "below") {
      this.style.top = `${placement.top}px`;
      this.style.removeProperty("bottom");
      return;
    }
    this.style.bottom = `${placement.bottom}px`;
    this.style.removeProperty("top");
  }

  // The trigger's own click toggles the panel, so a press on it must not close the panel first and let the click reopen it.
  private hideOnOutsidePointer(event: PointerEvent): void {
    const path = event.composedPath();
    if (path.includes(this)) return;
    if (this.trigger && path.includes(this.trigger)) return;
    this.hideOverlay();
  }
}

export class SPopoverElement extends AnchoredElement {
  static readonly spec = POPOVER_SPEC;

  protected describeHost(): string[] {
    return this.layoutHost("box");
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.setAttribute("role", "dialog");
  }
}

const MENU_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

function readNextMenuIndex(key: string, index: number, count: number): number {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (key === "ArrowDown") return (index + 1) % count;
  return (index - 1 + count) % count;
}

/** A list of actions in a popover. Arrow keys move between them, Home and End jump, and choosing one closes the menu. */
export class SMenuElement extends AnchoredElement {
  static readonly spec = MENU_SPEC;

  protected buildContent(root: ShadowRoot): void {
    super.buildContent(root);
    this.addEventListener("keydown", (event) => this.moveBetweenItems(event));
    this.addEventListener("click", (event) => this.closeAfterChoice(event));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.setAttribute("role", "menu");
    const label = readText(this.readOwn("accessibilityLabel"));
    if (label === undefined) this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", label);
    for (const item of this.children) if (!item.hasAttribute("role")) item.setAttribute("role", "menuitem");
  }

  private moveBetweenItems(event: KeyboardEvent): void {
    if (!this.isOpen) return;
    if (event.key === "Tab") {
      this.hideOverlay();
      return;
    }
    if (!MENU_KEYS.has(event.key)) return;
    const items = collectTabbables(this);
    if (items.length === 0) return;
    event.preventDefault();
    const index = items.findIndex((item) => item === readDeepActiveElement());
    items[readNextMenuIndex(event.key, index, items.length)]?.focus();
  }

  private closeAfterChoice(event: Event): void {
    const isItem = collectTabbables(this).some((item) => event.composedPath().includes(item));
    if (isItem) this.hideOverlay();
  }
}

const TOOLTIP_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { position: fixed; z-index: var(--ext-layer-popover); display: block; box-sizing: border-box; visibility: hidden; opacity: 0; pointer-events: none; max-inline-size: min(var(--ext-size-tooltip-max), 100%); padding: var(--ext-space-small-300) var(--ext-space-small-100); border-radius: var(--ext-radius-small); background: var(--ext-color-text); color: var(--ext-color-surface); font-size: var(--ext-font-size-small); transition: opacity var(--ext-motion-fast), visibility var(--ext-motion-fast); }
  :host([data-visible]) { visibility: visible; opacity: 1; }
  :host([data-side="below"]) { margin-block-start: var(--ext-space-small-200); }
  :host([data-side="above"]) { margin-block-end: var(--ext-space-small-200); }
`;

/** The element in an event's path whose `interestFor` names the tooltip, so a button, link or clickable can open it. */
export function readInterestSource(event: Event, tooltipId: string): HTMLElement | undefined {
  for (const node of event.composedPath()) {
    if (!(node instanceof HTMLElement)) continue;
    const named = Reflect.get(node, "interestFor") ?? node.getAttribute("interestfor");
    if (named === tooltipId) return node;
  }
  return undefined;
}

function readMilliseconds(element: HTMLElement, variable: string): number {
  const milliseconds = Number.parseFloat(getComputedStyle(element).getPropertyValue(variable));
  return Number.isFinite(milliseconds) ? milliseconds : 0;
}

/**
 * A short hint for the element whose `interestFor` names it. It opens when the pointer rests on that element and at once
 * when the element takes focus, closes when either leaves and on Escape, and sits above the element, or below it with no room above.
 */
export class STooltipElement extends ExtensionElement {
  static readonly spec = TOOLTIP_SPEC;
  static readonly styles = TOOLTIP_STYLES;

  #root: Node | undefined;
  #source: HTMLElement | undefined;
  #pendingSource: HTMLElement | undefined;
  #hoverTimer: ReturnType<typeof setTimeout> | undefined;
  readonly #onPointerOver = (event: Event): void => this.startHover(event);
  readonly #onPointerOut = (event: Event): void => this.endHover(event);
  readonly #onFocusIn = (event: Event): void => this.open(event);
  readonly #onFocusOut = (event: Event): void => this.endFocus(event);
  readonly #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") this.close();
  };

  get isVisible(): boolean {
    return this.hasAttribute("data-visible");
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.#root = this.getRootNode();
    this.#root.addEventListener("pointerover", this.#onPointerOver);
    this.#root.addEventListener("pointerout", this.#onPointerOut);
    this.#root.addEventListener("focusin", this.#onFocusIn);
    this.#root.addEventListener("focusout", this.#onFocusOut);
  }

  disconnectedCallback(): void {
    this.close();
    this.#root?.removeEventListener("pointerover", this.#onPointerOver);
    this.#root?.removeEventListener("pointerout", this.#onPointerOut);
    this.#root?.removeEventListener("focusin", this.#onFocusIn);
    this.#root?.removeEventListener("focusout", this.#onFocusOut);
  }

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle(), document.createElement("slot"));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.setAttribute("role", "tooltip");
  }

  private readSource(event: Event): HTMLElement | undefined {
    return this.id === "" ? undefined : readInterestSource(event, this.id);
  }

  private startHover(event: Event): void {
    const source = this.readSource(event);
    if (!source || source === this.#source || source === this.#pendingSource) return;
    clearTimeout(this.#hoverTimer);
    this.#pendingSource = source;
    const delay = readMilliseconds(this, "--ext-motion-tooltip-delay");
    this.#hoverTimer = setTimeout(() => this.show(source), delay);
  }

  private endHover(event: Event): void {
    const source = this.readSource(event);
    if (!source) return;
    const next = event instanceof MouseEvent ? event.relatedTarget : null;
    if (next instanceof Node && isComposedDescendant(source, next)) return;
    clearTimeout(this.#hoverTimer);
    if (!isComposedDescendant(source, readDeepActiveElement())) this.close();
  }

  private open(event: Event): void {
    const source = this.readSource(event);
    if (!source) return;
    clearTimeout(this.#hoverTimer);
    this.show(source);
  }

  private endFocus(event: Event): void {
    if (this.readSource(event)) this.close();
  }

  private show(source: HTMLElement): void {
    this.#source = source;
    this.dataset.side = "above";
    this.setAttribute("data-visible", "");
    document.addEventListener("keydown", this.#onKeyDown);
    const panel = this.getBoundingClientRect();
    const placement = placeBesideTrigger(source.getBoundingClientRect(), { width: panel.width, height: panel.height }, { width: window.innerWidth, height: window.innerHeight }, { alignment: "center", prefer: "above" });
    this.dataset.side = placement.side === "below" ? "below" : "above";
    this.style.left = `${placement.left}px`;
    this.style.removeProperty("top");
    this.style.removeProperty("bottom");
    if (placement.side === "below") this.style.top = `${placement.top}px`;
    else this.style.bottom = `${placement.bottom}px`;
  }

  private close(): void {
    clearTimeout(this.#hoverTimer);
    this.#source = undefined;
    this.#pendingSource = undefined;
    this.removeAttribute("data-visible");
    document.removeEventListener("keydown", this.#onKeyDown);
  }
}

export const POPOVER_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SPopoverElement, SMenuElement, STooltipElement];
