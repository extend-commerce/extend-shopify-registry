// @vitest-environment jsdom
import { h, render } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { COPY_TEXT_EVENT } from "./command-target";
import { definePosElements } from "./define-pos-elements";
import type { SModalElement } from "./modal-element";
import { createChild, findElement, mountElement, readHostStyle } from "./mount-for-test";
import type { PosElement } from "./pos-element";

beforeAll(() => definePosElements());

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
});

function readLook(element: PosElement): string | undefined {
  return element.dataset.look;
}

async function mountButtonIn(parentTag: string, slot: string, props: Record<string, unknown> = {}): Promise<PosElement> {
  const parent = createChild(parentTag);
  const button = createChild("s-button") as PosElement;
  Object.assign(button, props);
  if (slot) button.slot = slot;
  parent.append(button);
  document.body.append(parent);
  await button.updateComplete;
  return button;
}

describe("s-button", () => {
  it("draws the primary and secondary variants, and an auto button as a secondary one", async () => {
    const primary = await mountButtonIn("div", "", { variant: "primary" });
    const secondary = await mountButtonIn("div", "", { variant: "secondary" });
    const auto = await mountButtonIn("div", "");
    expect([readLook(primary), readLook(secondary), readLook(auto)]).toEqual(["primary", "secondary", "secondary"]);
  });

  it("draws an auto button as primary in the primary-action slot of an empty state", async () => {
    expect(readLook(await mountButtonIn("s-empty-state", "primary-action"))).toBe("primary");
    expect(readLook(await mountButtonIn("s-empty-state", "secondary-actions"))).toBe("secondary");
  });

  it("draws the buttons that Shopify's examples put in a section, a page, a banner and a modal as it draws them", async () => {
    expect(readLook(await mountButtonIn("s-section", "secondary-actions"))).toBe("text");
    expect(readLook(await mountButtonIn("s-page", "secondary-actions"))).toBe("text");
    expect(readLook(await mountButtonIn("s-banner", "primary-action"))).toBe("banner");
    expect(readLook(await mountButtonIn("s-modal", "primary-action"))).toBe("modal");
    expect(readLook(await mountButtonIn("s-modal", "secondary-actions"))).toBe("modal");
  });

  it("redraws when its slot changes", async () => {
    const button = await mountButtonIn("s-section", "");
    expect(readLook(button)).toBe("secondary");
    button.slot = "secondary-actions";
    await button.updateComplete;
    expect(readLook(button)).toBe("text");
  });

  it("colours a critical button from the tone tokens", async () => {
    const button = await mountButtonIn("div", "", { tone: "critical" });
    expect(readHostStyle(button)).toContain("--tone-color: var(--pos-color-button-critical)");
  });

  it("rejects a tone the types do not list", () => {
    expect(() => Reflect.set(document.createElement("s-button"), "tone", "success")).toThrow(RangeError);
    expect(() => Reflect.set(document.createElement("s-button"), "variant", "tertiary")).toThrow(RangeError);
  });

  it("runs the onClick that a Preact template sets", async () => {
    const onClick = vi.fn();
    render(h("s-button", { onClick }, "Add customer"), document.body);
    findElement("s-button").click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not run onClick while it is disabled or loading", async () => {
    const onClick = vi.fn();
    render(h("s-button", { onClick, disabled: true }, "Add customer"), document.body);
    findElement("s-button").click();
    render(h("s-button", { onClick, loading: true }, "Add customer"), document.body);
    findElement("s-button").click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("shows a loading indicator and marks the control busy", async () => {
    const button = await mountButtonIn("div", "", { loading: true });
    expect(button.hasAttribute("data-loading")).toBe(true);
    expect(button.shadowRoot?.querySelector(".control")?.getAttribute("aria-busy")).toBe("true");
  });

  it("opens and closes a modal through command and commandFor", async () => {
    const modal = await mountElement<SModalElement>("s-modal", (element) => {
      element.id = "details";
    });
    const opener = await mountButtonIn("div", "", { command: "--show", commandFor: "details" });
    opener.click();
    expect(modal.isOpen).toBe(true);
    const closer = await mountButtonIn("div", "", { command: "--hide", commandFor: "details" });
    closer.click();
    expect(modal.isOpen).toBe(false);
    const toggler = await mountButtonIn("div", "", { command: "--toggle", commandFor: "details" });
    toggler.click();
    expect(modal.isOpen).toBe(true);
  });

  it("sends the target a command event that carries the command and the button, so any element can answer it", async () => {
    const target = await mountElement("s-box", (element) => {
      element.id = "listener";
    });
    const received: { command: unknown; source: unknown }[] = [];
    target.addEventListener("command", (event) => received.push({ command: Reflect.get(event, "command"), source: Reflect.get(event, "source") }));
    const button = await mountButtonIn("div", "", { command: "--toggle", commandFor: "listener" });
    button.click();
    expect(received).toEqual([{ command: "--toggle", source: button }]);
  });

  it.each(["s-date-picker", "s-time-picker", "s-date-spinner"])("opens and closes a %s through command and commandFor", async (tag) => {
    const picker = await mountElement(tag, (element) => {
      element.id = "picker";
    });
    const opener = await mountButtonIn("div", "", { command: "--show", commandFor: "picker" });
    const closer = await mountButtonIn("div", "", { command: "--hide", commandFor: "picker" });
    expect(picker.hasAttribute("data-open")).toBe(false);
    opener.click();
    expect(picker.hasAttribute("data-open")).toBe(true);
    closer.click();
    expect(picker.hasAttribute("data-open")).toBe(false);
  });

  it("treats a missing command as --auto, which toggles", async () => {
    const modal = await mountElement<SModalElement>("s-modal", (element) => {
      element.id = "auto-target";
    });
    const button = await mountButtonIn("div", "", { commandFor: "auto-target" });
    button.click();
    expect(modal.isOpen).toBe(true);
  });

  it("does nothing when commandFor names no element", async () => {
    const button = await mountButtonIn("div", "", { command: "--show", commandFor: "nobody" });
    expect(() => button.click()).not.toThrow();
  });
});

describe("s-link", () => {
  it("runs the onClick that a Preact template sets and takes its label from accessibilityLabel", async () => {
    const onClick = vi.fn();
    render(h("s-link", { onClick, accessibilityLabel: "Open the shipping settings" }, "Tappable link"), document.body);
    const link = findElement<PosElement>("s-link");
    await link.updateComplete;
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(link.shadowRoot?.querySelector(".link")?.getAttribute("aria-label")).toBe("Open the shipping settings");
  });

  it("opens a modal through command and commandFor", async () => {
    const modal = await mountElement<SModalElement>("s-modal", (element) => {
      element.id = "from-link";
    });
    const link = await mountElement("s-link", (element) => Object.assign(element, { command: "--show", commandFor: "from-link" }));
    link.click();
    expect(modal.isOpen).toBe(true);
  });

  it("opens a date picker through command and commandFor", async () => {
    const picker = await mountElement("s-date-picker", (element) => {
      element.id = "link-picker";
    });
    const link = await mountElement("s-link", (element) => Object.assign(element, { command: "--show", commandFor: "link-picker" }));
    link.click();
    expect(picker.hasAttribute("data-open")).toBe(true);
  });

  it("asks the host to copy the text of the element that --copy names", async () => {
    document.body.append(createChild("p", { id: "code" }, "SAVE10"));
    const link = await mountElement("s-link", (element) => Object.assign(element, { command: "--copy", commandFor: "code" }));
    const onCopy = vi.fn();
    document.addEventListener(COPY_TEXT_EVENT, (event) => onCopy(Reflect.get(event, "detail")));
    link.click();
    expect(onCopy).toHaveBeenCalledWith("SAVE10");
  });
});

describe("s-clickable", () => {
  it("is a button for assistive technology and runs onClick, also from the keyboard", async () => {
    const onClick = vi.fn();
    render(h("s-clickable", { onClick }, "View shipping settings"), document.body);
    const clickable = findElement<PosElement>("s-clickable");
    await clickable.updateComplete;
    expect(clickable.getAttribute("role")).toBe("button");
    clickable.click();
    clickable.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    clickable.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("shades its content while it is pressed", async () => {
    const clickable = await mountElement("s-clickable");
    clickable.dispatchEvent(new Event("pointerdown"));
    expect(clickable.hasAttribute("data-pressed")).toBe(true);
    clickable.dispatchEvent(new Event("pointerup"));
    expect(clickable.hasAttribute("data-pressed")).toBe(false);
  });

  it("ignores taps and drops out of the tab order while it is disabled", async () => {
    const onClick = vi.fn();
    render(h("s-clickable", { onClick, disabled: true }, "View shipping settings"), document.body);
    const clickable = findElement<PosElement>("s-clickable");
    await clickable.updateComplete;
    clickable.click();
    expect(onClick).not.toHaveBeenCalled();
    expect(clickable.tabIndex).toBe(-1);
    expect(clickable.getAttribute("aria-disabled")).toBe("");
  });
});

describe("s-tile", () => {
  it("shows its heading and subheading and hides the subheading when there is none", async () => {
    const tile = await mountElement("s-tile", (element) => Object.assign(element, { heading: "Extension title", subheading: "Subtitle" }));
    expect(tile.shadowRoot?.querySelector(".heading")?.textContent).toBe("Extension title");
    expect(tile.shadowRoot?.querySelector<HTMLElement>(".subheading")?.hidden).toBe(false);
    const plain = await mountElement("s-tile", (element) => Object.assign(element, { heading: "Only a heading" }));
    expect(plain.shadowRoot?.querySelector<HTMLElement>(".subheading")?.hidden).toBe(true);
  });

  it("draws the heading at the tile heading size in a strong weight and the subheading at its own size", async () => {
    const tile = await mountElement("s-tile", (element) => Object.assign(element, { heading: "Extension title", subheading: "Subtitle" }));
    const styles = tile.shadowRoot?.querySelector("style")?.textContent ?? "";
    expect(styles).toMatch(/\.heading \{[^}]*font-size: var\(--pos-font-size-tile-heading\)[^}]*font-weight: var\(--pos-font-weight-strong\)/);
    expect(styles).toMatch(/\.subheading \{[^}]*font-size: var\(--pos-font-size-tile-subheading\)/);
  });

  it("draws the accent tone and the neutral one", async () => {
    const accent = await mountElement("s-tile", (element) => Object.assign(element, { tone: "accent" }));
    const neutral = await mountElement("s-tile", (element) => Object.assign(element, { tone: "neutral" }));
    expect([accent.dataset.tone, neutral.dataset.tone]).toEqual(["accent", "neutral"]);
  });

  it("shows the item count only when it is above zero", async () => {
    const counted = await mountElement("s-tile", (element) => Object.assign(element, { itemCount: 3 }));
    const empty = await mountElement("s-tile", (element) => Object.assign(element, { itemCount: 0 }));
    expect(counted.shadowRoot?.querySelector<HTMLElement>(".count")?.hidden).toBe(false);
    expect(counted.shadowRoot?.querySelector(".count")?.textContent).toBe("3");
    expect(empty.shadowRoot?.querySelector<HTMLElement>(".count")?.hidden).toBe(true);
  });

  it("runs onClick, except while it is disabled", async () => {
    const onClick = vi.fn();
    render(h("s-tile", { onClick, heading: "Loyalty" }), document.body);
    findElement("s-tile").click();
    expect(onClick).toHaveBeenCalledOnce();
    render(h("s-tile", { onClick, heading: "Loyalty", disabled: true }), document.body);
    findElement("s-tile").click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
