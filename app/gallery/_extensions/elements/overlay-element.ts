import { COMMAND_EVENT, readCommand } from "../../_pos/elements/command-target";
import { ExtensionElement } from "./extension-element";
import { createResponsiveStyle } from "./responsive-style";
import { collectTabbables, isComposedDescendant, readDeepActiveElement, readWrappedFocusTarget } from "./focus-order";

const openOverlays: OverlayElement[] = [];

function closeTopOverlayOnEscape(event: KeyboardEvent): void {
  if (event.key !== "Escape") return;
  const top = openOverlays.at(-1);
  if (!top) return;
  event.preventDefault();
  top.hideOverlay();
}

function addToOpenOverlays(overlay: OverlayElement): void {
  if (openOverlays.length === 0) document.addEventListener("keydown", closeTopOverlayOnEscape);
  openOverlays.push(overlay);
}

function removeFromOpenOverlays(overlay: OverlayElement): void {
  const index = openOverlays.indexOf(overlay);
  if (index !== -1) openOverlays.splice(index, 1);
  if (openOverlays.length === 0) document.removeEventListener("keydown", closeTopOverlayOnEscape);
}

/** How long the show and hide motion lasts, read from the look tokens. Zero when the visitor asks for reduced motion. */
function readMotionMilliseconds(element: HTMLElement): number {
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  const milliseconds = Number.parseFloat(getComputedStyle(element).getPropertyValue("--ext-motion-fast"));
  return Number.isFinite(milliseconds) ? milliseconds : 0;
}

function readTriggerFocusTarget(trigger: HTMLElement | undefined): HTMLElement | null {
  return (trigger && collectTabbables(trigger).at(0)) ?? readDeepActiveElement();
}

/**
 * What a modal, sheet, popover and menu share: opened by a button's `command` and `commandFor` or by a method, closed by
 * Escape (the topmost one first), `show` and `hide` events straight away and `aftershow` and `afterhide` once the motion is over.
 * Focus returns to the trigger on close, if it is still inside the overlay.
 * A subclass draws the overlay and says whether Tab stays inside it.
 */
export abstract class OverlayElement extends ExtensionElement {
  #returnFocusTo: HTMLElement | null = null;
  #trigger: HTMLElement | undefined;
  #afterTimer: ReturnType<typeof setTimeout> | undefined;

  get isOpen(): boolean {
    return this.hasAttribute("data-open");
  }

  /** True when no overlay opened after this one is still open. Only the topmost one may take focus back. */
  protected get isTopmost(): boolean {
    return openOverlays.at(-1) === this;
  }

  /** The element that opened the overlay, when a command did it. */
  protected get trigger(): HTMLElement | undefined {
    return this.#trigger;
  }

  showOverlay(): void {
    this.openFrom(undefined);
  }

  hideOverlay(): void {
    if (!this.isOpen) return;
    this.removeAttribute("data-open");
    removeFromOpenOverlays(this);
    this.dispatchEvent(new Event("hide"));
    this.didHide();
    this.returnFocus();
    this.scheduleAfterEvent("afterhide");
  }

  toggleOverlay(): void {
    if (this.isOpen) this.hideOverlay();
    else this.showOverlay();
  }

  disconnectedCallback(): void {
    this.hideOverlay();
  }

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle());
    this.addEventListener(COMMAND_EVENT, (event) => this.runCommandEvent(event));
    this.addEventListener("keydown", (event) => this.keepFocusInside(event));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.toggleAttribute("data-overlay", true);
  }

  /** The element that holds the overlay's content, which Tab cycles through and focus falls back to. */
  protected abstract readFocusContainer(): HTMLElement | null;

  protected shouldTrapFocus(): boolean {
    return false;
  }

  protected didShow(): void {}

  protected didHide(): void {}

  /** Moves focus to the first control in the content, or to the container when it has none. */
  protected moveFocusIn(): void {
    const [first] = collectTabbables(this);
    (first ?? this.readFocusContainer())?.focus();
  }

  private openFrom(trigger: HTMLElement | undefined): void {
    if (this.isOpen) return;
    this.#trigger = trigger;
    this.#returnFocusTo = readTriggerFocusTarget(trigger);
    this.setAttribute("data-open", "");
    addToOpenOverlays(this);
    this.dispatchEvent(new Event("show"));
    this.didShow();
    this.scheduleAfterEvent("aftershow");
  }

  private runCommandEvent(event: Event): void {
    const command = readCommand(event);
    const source = Reflect.get(event, "source");
    const trigger = source instanceof HTMLElement ? source : undefined;
    if (command === "--show") this.openFrom(trigger);
    else if (command === "--hide") this.hideOverlay();
    else if (command === "--toggle" || command === "--auto") {
      if (this.isOpen) this.hideOverlay();
      else this.openFrom(trigger);
    }
  }

  private keepFocusInside(event: KeyboardEvent): void {
    const container = this.readFocusContainer();
    if (event.key !== "Tab" || !this.isOpen || !this.shouldTrapFocus() || !container) return;
    const tabbables = collectTabbables(container);
    if (tabbables.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }
    const target = readWrappedFocusTarget(tabbables, readDeepActiveElement(), event.shiftKey);
    if (!target) return;
    event.preventDefault();
    target.focus();
  }

  private returnFocus(): void {
    const target = this.#returnFocusTo;
    this.#returnFocusTo = null;
    const active = readDeepActiveElement();
    const isFocusHere = active === null || active === document.body || isComposedDescendant(this, active);
    if (target?.isConnected && isFocusHere) target.focus();
  }

  private scheduleAfterEvent(eventName: "aftershow" | "afterhide"): void {
    clearTimeout(this.#afterTimer);
    this.#afterTimer = setTimeout(() => this.dispatchEvent(new Event(eventName)), readMotionMilliseconds(this));
  }
}
