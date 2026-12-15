// @vitest-environment jsdom
import { h, render } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PosElement } from "../../_pos/elements/pos-element";
import { SModalElement } from "./dialog-elements";
import { defineExtensionElements } from "./define-extension-elements";
import { readDeepActiveElement } from "./focus-order";
import type { OverlayElement } from "./overlay-element";

beforeAll(() => defineExtensionElements());

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
  vi.useRealTimers();
});

async function mount<T extends PosElement>(tag: string, props: Record<string, unknown> = {}, parent: HTMLElement = document.body): Promise<T> {
  const element = document.createElement(tag) as T;
  Object.assign(element, props);
  parent.append(element);
  await element.updateComplete;
  return element;
}

// A child added to an overlay that has already drawn needs one more turn, because the overlay redraws on `slotchange`.
async function mountButton(props: Record<string, unknown>, slot?: string, parent: HTMLElement = document.body): Promise<PosElement> {
  const button = await mount("s-button", props, parent);
  if (slot) button.slot = slot;
  await wait();
  if (parent instanceof PosElement) await parent.updateComplete;
  return button;
}

function innerControl(element: Element): HTMLElement {
  const control = element.shadowRoot?.querySelector<HTMLElement>(".control, .link, .pin, .close");
  if (!control) throw new Error("No control inside");
  return control;
}

function press(key: string, options: KeyboardEventInit = {}, target: EventTarget = document): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true, ...options });
  target.dispatchEvent(event);
  return event;
}

function recordEvents(element: HTMLElement, names: readonly string[]): string[] {
  const seen: string[] = [];
  for (const name of names) element.addEventListener(name, () => seen.push(name));
  return seen;
}

async function wait(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("an overlay's methods and events", () => {
  it("keeps showOverlay, hideOverlay and toggleOverlay callable, though the package types list hideOverlay as a property", async () => {
    for (const tag of ["s-modal", "s-sheet", "s-popover", "s-menu"]) {
      const overlay = await mount<OverlayElement & PosElement>(tag);
      expect([typeof overlay.showOverlay, typeof overlay.hideOverlay, typeof overlay.toggleOverlay]).toEqual(["function", "function", "function"]);
      overlay.showOverlay();
      expect(overlay.isOpen).toBe(true);
      overlay.toggleOverlay();
      expect(overlay.isOpen).toBe(false);
    }
  });

  it("fires show and hide at once and aftershow and afterhide after the motion, without bubbling", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal", { heading: "Delivery" });
    const seen = recordEvents(modal, ["show", "aftershow", "hide", "afterhide"]);
    const parentSaw = vi.fn();
    document.body.addEventListener("show", parentSaw);
    modal.showOverlay();
    expect(seen).toEqual(["show"]);
    await wait();
    expect(seen).toEqual(["show", "aftershow"]);
    modal.hideOverlay();
    expect(seen).toEqual(["show", "aftershow", "hide"]);
    await wait();
    expect(seen).toEqual(["show", "aftershow", "hide", "afterhide"]);
    expect(parentSaw).not.toHaveBeenCalled();
  });

  it("waits for the motion token before it fires aftershow", async () => {
    vi.useFakeTimers();
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    modal.style.setProperty("--ext-motion-fast", "150ms");
    const seen = recordEvents(modal, ["aftershow"]);
    modal.showOverlay();
    vi.advanceTimersByTime(149);
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual(["aftershow"]);
  });

  it("does not fire aftershow when the overlay is hidden before the motion ends", async () => {
    vi.useFakeTimers();
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    modal.style.setProperty("--ext-motion-fast", "150ms");
    const seen = recordEvents(modal, ["aftershow", "afterhide"]);
    modal.showOverlay();
    vi.advanceTimersByTime(50);
    modal.hideOverlay();
    vi.advanceTimersByTime(200);
    expect(seen).toEqual(["afterhide"]);
  });

  it("does not fire show twice for a second showOverlay, or hide for an overlay that is closed", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    const seen = recordEvents(modal, ["show", "hide"]);
    modal.hideOverlay();
    modal.showOverlay();
    modal.showOverlay();
    expect(seen).toEqual(["show"]);
  });

  it("reaches a Preact listener through onShow and onHide", async () => {
    const onShow = vi.fn();
    const onHide = vi.fn();
    render(h("s-modal", { id: "m", onShow, onHide }), document.body);
    const modal = document.body.querySelector("s-modal");
    if (!(modal instanceof SModalElement)) throw new Error("No modal");
    await modal.updateComplete;
    modal.showOverlay();
    modal.hideOverlay();
    expect([onShow.mock.calls.length, onHide.mock.calls.length]).toEqual([1, 1]);
  });
});

describe("a command from a button", () => {
  async function mountPair(overlayTag: string, buttonProps: Record<string, unknown>): Promise<{ overlay: OverlayElement & PosElement; button: PosElement }> {
    const button = await mountButton({ commandFor: "target", ...buttonProps });
    const overlay = await mount<OverlayElement & PosElement>(overlayTag, { id: "target" });
    return { overlay, button };
  }

  it.each(["s-modal", "s-sheet", "s-popover", "s-menu"])("%s opens with --show and closes with --hide", async (tag) => {
    const { overlay, button } = await mountPair(tag, { command: "--show" });
    innerControl(button).click();
    expect(overlay.isOpen).toBe(true);
    innerControl(button).click();
    expect(overlay.isOpen).toBe(true);
    const hider = await mountButton({ commandFor: "target", command: "--hide" });
    innerControl(hider).click();
    expect(overlay.isOpen).toBe(false);
  });

  it.each(["--toggle", "--auto"])("toggles with %s", async (command) => {
    const { overlay, button } = await mountPair("s-modal", { command });
    innerControl(button).click();
    expect(overlay.isOpen).toBe(true);
    overlay.hideOverlay();
    innerControl(button).click();
    expect(overlay.isOpen).toBe(true);
    innerControl(button).click();
    expect(overlay.isOpen).toBe(false);
  });

  it("opens from a link and from a clickable too", async () => {
    const overlay = await mount<OverlayElement & PosElement>("s-modal", { id: "target" });
    const link = await mount("s-link", { commandFor: "target", command: "--show" });
    innerControl(link).click();
    expect(overlay.isOpen).toBe(true);
    overlay.hideOverlay();
    const clickable = await mount("s-clickable", { commandFor: "target", command: "--show" });
    innerControl(clickable).click();
    expect(overlay.isOpen).toBe(true);
  });

  it("does nothing for an id that matches no overlay", async () => {
    const overlay = await mount<OverlayElement & PosElement>("s-modal", { id: "other" });
    const button = await mountButton({ commandFor: "missing", command: "--show" });
    innerControl(button).click();
    expect(overlay.isOpen).toBe(false);
  });
});

describe("s-modal and s-sheet", () => {
  it("draws the heading, the size, no padding and the footer only when it has an action", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal", { heading: "Delivery", size: "large", padding: "none" });
    const root = modal.shadowRoot as ShadowRoot;
    expect(root.querySelector(".title")?.textContent).toBe("Delivery");
    expect(modal.dataset.size).toBe("large");
    expect(modal.dataset.padding).toBe("none");
    expect(root.querySelector<HTMLElement>(".footer")?.hidden).toBe(true);
    await mountButton({}, "primary-action", modal);
    await modal.updateComplete;
    await wait();
    expect(root.querySelector<HTMLElement>(".footer")?.hidden).toBe(false);
  });

  it("names the dialog from its heading, or from accessibilityLabel when it has one", async () => {
    const titled = await mount("s-modal", { heading: "Delivery" });
    expect(titled.shadowRoot?.querySelector(".card")?.getAttribute("aria-labelledby")).toBe("title");
    const labelled = await mount("s-modal", { heading: "Delivery", accessibilityLabel: "Delivery options" });
    expect(labelled.shadowRoot?.querySelector(".card")?.getAttribute("aria-label")).toBe("Delivery options");
    expect(labelled.shadowRoot?.querySelector(".card")?.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("opens a sheet that has defaultOpen when it first draws", async () => {
    const sheet = await mount<OverlayElement & PosElement>("s-sheet", { defaultOpen: true });
    expect(sheet.isOpen).toBe(true);
    sheet.hideOverlay();
    await sheet.updateComplete;
    expect(sheet.isOpen).toBe(false);
  });

  it("moves focus to the first control, and back to the button that opened it", async () => {
    const trigger = await mountButton({ commandFor: "target", command: "--show" });
    const modal = await mount<OverlayElement & PosElement>("s-modal", { id: "target", heading: "Delivery" });
    const confirm = await mountButton({}, "primary-action", modal);
    innerControl(trigger).focus();
    innerControl(trigger).click();
    expect(readDeepActiveElement()).toBe(innerControl(confirm));
    modal.hideOverlay();
    expect(readDeepActiveElement()).toBe(innerControl(trigger));
  });

  it("focuses the dialog itself when the content has nothing to focus", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    modal.showOverlay();
    expect(modal.shadowRoot?.activeElement).toBe(modal.shadowRoot?.querySelector(".card"));
  });

  it("keeps Tab inside: Tab on the last control goes to the first, and Shift Tab on the first goes to the last", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal", { heading: "Delivery" });
    const last = await mountButton({}, "primary-action", modal);
    const close = modal.shadowRoot?.querySelector<HTMLElement>(".close");
    modal.showOverlay();
    innerControl(last).focus();
    const forward = press("Tab", {}, innerControl(last));
    expect(forward.defaultPrevented).toBe(true);
    expect(readDeepActiveElement()).toBe(close);
    const backward = press("Tab", { shiftKey: true }, close ?? document);
    expect(backward.defaultPrevented).toBe(true);
    expect(readDeepActiveElement()).toBe(innerControl(last));
  });

  it("leaves Tab to the browser in the middle of the controls", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    const first = await mountButton({}, "secondary-actions", modal);
    await mountButton({}, "primary-action", modal);
    modal.showOverlay();
    innerControl(first).focus();
    expect(press("Tab", {}, innerControl(first)).defaultPrevented).toBe(false);
  });

  it("pulls focus back in when it lands outside the open modal", async () => {
    const outside = document.createElement("button");
    document.body.append(outside);
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    const action = await mountButton({}, "primary-action", modal);
    modal.showOverlay();
    outside.focus();
    expect(readDeepActiveElement()).toBe(innerControl(action));
  });

  it("closes on Escape, on the close button and on a click on the scrim", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    modal.showOverlay();
    expect(press("Escape").defaultPrevented).toBe(true);
    expect(modal.isOpen).toBe(false);
    modal.showOverlay();
    modal.shadowRoot?.querySelector<HTMLElement>(".close")?.click();
    expect(modal.isOpen).toBe(false);
    modal.showOverlay();
    modal.shadowRoot?.querySelector<HTMLElement>(".scrim")?.click();
    expect(modal.isOpen).toBe(false);
  });

  it("closes only the topmost overlay on Escape", async () => {
    const outer = await mount<OverlayElement & PosElement>("s-modal");
    const inner = await mount<OverlayElement & PosElement>("s-sheet");
    outer.showOverlay();
    inner.showOverlay();
    press("Escape");
    expect([outer.isOpen, inner.isOpen]).toEqual([true, false]);
    press("Escape");
    expect(outer.isOpen).toBe(false);
  });

  it("stops listening for Escape once nothing is open", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    modal.showOverlay();
    modal.hideOverlay();
    expect(press("Escape").defaultPrevented).toBe(false);
  });

  it("hides when it is removed from the page", async () => {
    const modal = await mount<OverlayElement & PosElement>("s-modal");
    const seen = recordEvents(modal, ["hide"]);
    modal.showOverlay();
    modal.remove();
    expect(seen).toEqual(["hide"]);
    expect(press("Escape").defaultPrevented).toBe(false);
  });

  it("does not take a Tab stop from a nested overlay that is closed", async () => {
    const outer = await mount<OverlayElement & PosElement>("s-modal");
    const action = await mountButton({}, "primary-action", outer);
    const nested = await mount<OverlayElement & PosElement>("s-modal", {}, outer);
    await mountButton({}, "primary-action", nested);
    outer.showOverlay();
    innerControl(action).focus();
    expect(press("Tab", {}, innerControl(action)).defaultPrevented).toBe(true);
    expect(readDeepActiveElement()).toBe(outer.shadowRoot?.querySelector(".close"));
  });

  it("draws the scrim with the translucent token, not the flat grey", async () => {
    const modal = await mount("s-modal");
    const styles = Array.from(modal.shadowRoot?.querySelectorAll("style") ?? []).map((style) => style.textContent).join("");
    expect(styles).toContain("var(--ext-color-scrim-translucent)");
    expect(styles).not.toContain("var(--ext-color-scrim)");
  });
});

describe("s-popover and s-menu", () => {
  function mockRectangle(element: Element, rectangle: { left: number; top: number; width: number; height: number }): void {
    element.getBoundingClientRect = () => ({ ...rectangle, right: rectangle.left + rectangle.width, bottom: rectangle.top + rectangle.height, x: rectangle.left, y: rectangle.top, toJSON: () => rectangle });
  }

  it("opens below its trigger and leaves room above when it does not fit below", async () => {
    Object.assign(window, { innerWidth: 800, innerHeight: 600 });
    const trigger = await mountButton({ commandFor: "target", command: "--toggle" });
    const popover = await mount<OverlayElement & PosElement>("s-popover", { id: "target" });
    mockRectangle(popover, { left: 0, top: 0, width: 200, height: 100 });
    mockRectangle(trigger, { left: 40, top: 20, width: 80, height: 40 });
    innerControl(trigger).click();
    expect([popover.dataset.side, popover.style.left, popover.style.top]).toEqual(["below", "40px", "60px"]);
    innerControl(trigger).click();
    mockRectangle(trigger, { left: 700, top: 540, width: 80, height: 40 });
    innerControl(trigger).click();
    expect([popover.dataset.side, popover.style.left, popover.style.bottom]).toEqual(["above", "600px", "60px"]);
  });

  it("closes on a press outside, but not on the trigger or inside itself", async () => {
    const trigger = await mountButton({ commandFor: "target", command: "--show" });
    const popover = await mount<OverlayElement & PosElement>("s-popover", { id: "target" });
    const inside = await mountButton({}, undefined, popover);
    const outside = document.createElement("div");
    document.body.append(outside);
    innerControl(trigger).click();
    const press1 = (target: EventTarget): void => void target.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    press1(innerControl(trigger));
    press1(innerControl(inside));
    expect(popover.isOpen).toBe(true);
    press1(outside);
    expect(popover.isOpen).toBe(false);
  });

  it("returns focus to the trigger on Escape", async () => {
    const trigger = await mountButton({ commandFor: "target", command: "--show" });
    const popover = await mount<OverlayElement & PosElement>("s-popover", { id: "target" });
    await mountButton({}, undefined, popover);
    innerControl(trigger).focus();
    innerControl(trigger).click();
    expect(readDeepActiveElement()).not.toBe(innerControl(trigger));
    press("Escape");
    expect(readDeepActiveElement()).toBe(innerControl(trigger));
  });

  it("sizes itself from its size props", async () => {
    const popover = await mount("s-popover", { inlineSize: "320px", maxBlockSize: "200px" });
    const style = popover.shadowRoot?.querySelectorAll("style")[1]?.textContent ?? "";
    expect(style).toContain("inline-size: 320px");
    expect(style).toContain("max-block-size: 200px");
  });

  it("draws a menu as a list of actions that moves with the arrow keys and closes on a choice", async () => {
    const trigger = await mountButton({ commandFor: "actions", command: "--show" });
    const menu = await mount<OverlayElement & PosElement>("s-menu", { id: "actions", accessibilityLabel: "Order actions" });
    const first = await mountButton({}, undefined, menu);
    const second = await mountButton({}, undefined, menu);
    innerControl(trigger).click();
    expect(menu.getAttribute("role")).toBe("menu");
    expect(menu.getAttribute("aria-label")).toBe("Order actions");
    expect([first.getAttribute("role"), second.getAttribute("role")]).toEqual(["menuitem", "menuitem"]);
    expect(readDeepActiveElement()).toBe(innerControl(first));
    press("ArrowDown", {}, innerControl(first));
    expect(readDeepActiveElement()).toBe(innerControl(second));
    press("ArrowDown", {}, innerControl(second));
    expect(readDeepActiveElement()).toBe(innerControl(first));
    press("End", {}, innerControl(first));
    expect(readDeepActiveElement()).toBe(innerControl(second));
    press("ArrowUp", {}, innerControl(second));
    expect(readDeepActiveElement()).toBe(innerControl(first));
    innerControl(second).click();
    expect(menu.isOpen).toBe(false);
  });

  it("closes a menu on Tab", async () => {
    const menu = await mount<OverlayElement & PosElement>("s-menu");
    const item = await mountButton({}, undefined, menu);
    menu.showOverlay();
    press("Tab", {}, innerControl(item));
    expect(menu.isOpen).toBe(false);
  });
});

describe("s-tooltip", () => {
  async function mountTooltip(): Promise<{ tooltip: PosElement; button: PosElement }> {
    const button = await mountButton({ interestFor: "hint" });
    const tooltip = await mount("s-tooltip", { id: "hint" });
    tooltip.textContent = "Ships in two days";
    return { tooltip, button };
  }

  it("opens when the element that names it takes focus, and closes when focus leaves", async () => {
    const { tooltip, button } = await mountTooltip();
    expect(tooltip.hasAttribute("data-visible")).toBe(false);
    innerControl(button).dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    expect(tooltip.hasAttribute("data-visible")).toBe(true);
    innerControl(button).dispatchEvent(new FocusEvent("focusout", { bubbles: true, composed: true }));
    expect(tooltip.hasAttribute("data-visible")).toBe(false);
  });

  it("opens after the hover delay and closes when the pointer leaves", async () => {
    const { tooltip, button } = await mountTooltip();
    vi.useFakeTimers();
    tooltip.style.setProperty("--ext-motion-tooltip-delay", "400ms");
    innerControl(button).dispatchEvent(new MouseEvent("pointerover", { bubbles: true, composed: true }));
    vi.advanceTimersByTime(399);
    expect(tooltip.hasAttribute("data-visible")).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tooltip.hasAttribute("data-visible")).toBe(true);
    innerControl(button).dispatchEvent(new MouseEvent("pointerout", { bubbles: true, composed: true }));
    expect(tooltip.hasAttribute("data-visible")).toBe(false);
  });

  it("does not open if the pointer leaves before the delay", async () => {
    const { tooltip, button } = await mountTooltip();
    vi.useFakeTimers();
    tooltip.style.setProperty("--ext-motion-tooltip-delay", "400ms");
    innerControl(button).dispatchEvent(new MouseEvent("pointerover", { bubbles: true, composed: true }));
    vi.advanceTimersByTime(200);
    innerControl(button).dispatchEvent(new MouseEvent("pointerout", { bubbles: true, composed: true }));
    vi.advanceTimersByTime(500);
    expect(tooltip.hasAttribute("data-visible")).toBe(false);
  });

  it("closes on Escape", async () => {
    const { tooltip, button } = await mountTooltip();
    innerControl(button).dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    press("Escape");
    expect(tooltip.hasAttribute("data-visible")).toBe(false);
  });

  it("ignores an element whose interestFor names another tooltip", async () => {
    const tooltip = await mount("s-tooltip", { id: "hint" });
    const other = await mountButton({ interestFor: "elsewhere" });
    innerControl(other).dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    expect(tooltip.hasAttribute("data-visible")).toBe(false);
  });

  it("sits above the element, or below it when there is no room above", async () => {
    Object.assign(window, { innerWidth: 800, innerHeight: 600 });
    const { tooltip, button } = await mountTooltip();
    tooltip.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 30, right: 100, bottom: 30, x: 0, y: 0, toJSON: () => ({}) });
    innerControl(button).getBoundingClientRect = () => ({ left: 300, top: 200, width: 80, height: 40, right: 380, bottom: 240, x: 300, y: 200, toJSON: () => ({}) });
    innerControl(button).dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    expect(tooltip.dataset.side).toBe("above");
    innerControl(button).dispatchEvent(new FocusEvent("focusout", { bubbles: true, composed: true }));
    innerControl(button).getBoundingClientRect = () => ({ left: 300, top: 4, width: 80, height: 40, right: 380, bottom: 44, x: 300, y: 4, toJSON: () => ({}) });
    innerControl(button).dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    expect(tooltip.dataset.side).toBe("below");
  });
});
