// @vitest-environment jsdom
import { h, render } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { definePosElements } from "./define-pos-elements";
import type { SModalElement } from "./modal-element";
import { createChild, findElement, mountElement, readHostStyle } from "./mount-for-test";
import { COMMAND_EVENT } from "./command-target";
import type { PosElement } from "./pos-element";

beforeAll(() => definePosElements());

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
});

function sendCommand(target: HTMLElement, command: string): void {
  target.dispatchEvent(Object.assign(new Event(COMMAND_EVENT), { command }));
}

describe("s-badge", () => {
  it.each(["neutral", "info", "success", "warning", "critical", "caution"])("draws the %s tone from its colour tokens", async (tone) => {
    const badge = await mountElement("s-badge", (element) => Object.assign(element, { tone }));
    expect(readHostStyle(badge)).toContain(`background: var(--pos-color-${tone}-fill)`);
    expect(readHostStyle(badge)).toContain(`color: var(--pos-color-${tone}-text)`);
  });

  it("draws the auto tone as neutral", async () => {
    const badge = await mountElement("s-badge");
    expect(readHostStyle(badge)).toContain("background: var(--pos-color-neutral-fill)");
  });

  it("rejects a tone the types do not list", () => {
    expect(() => Reflect.set(document.createElement("s-badge"), "tone", "primary")).toThrow(RangeError);
  });
});

describe("s-banner", () => {
  it("draws the heading, the message and the primary action", async () => {
    const banner = await mountElement("s-banner", (element) => {
      Object.assign(element, { heading: "Marked as delivered", tone: "success" });
      element.append(createChild("s-button", { slot: "primary-action" }, "Dismiss"));
    });
    expect(banner.shadowRoot?.querySelector(".heading")?.textContent).toBe("Marked as delivered");
    expect(banner.shadowRoot?.querySelector<HTMLElement>(".action")?.hidden).toBe(false);
    expect(readHostStyle(banner)).toContain("background: var(--pos-color-success-fill)");
  });

  it.each([
    ["success", "success-fill", "success-text"],
    ["info", "info-fill", "info-text"],
    ["warning", "warning-fill", "warning-text"],
    ["critical", "critical-fill", "critical-text"],
    ["auto", "info-fill", "info-text"],
  ])("draws the %s tone with a matching fill and glyph colour", async (tone, fill, glyphColor) => {
    const banner = await mountElement("s-banner", (element) => Object.assign(element, { tone }));
    expect(readHostStyle(banner)).toContain(`background: var(--pos-color-${fill})`);
    expect(banner.shadowRoot?.querySelector<HTMLElement>(".icon")?.style.color).toBe(`var(--pos-color-${glyphColor})`);
    expect(banner.shadowRoot?.querySelector(".icon svg")).not.toBeNull();
  });

  it("is hidden by the hidden property that a template sets", async () => {
    render(h("s-banner", { heading: "Ready for shipping", hidden: true }), document.body);
    const banner = findElement<PosElement>("s-banner");
    expect(banner.hidden).toBe(true);
    render(h("s-banner", { heading: "Ready for shipping", hidden: false }), document.body);
    expect(banner.hidden).toBe(false);
  });
});

describe("s-spinner", () => {
  it("draws three bars and announces its label", async () => {
    const spinner = await mountElement("s-spinner", (element) => Object.assign(element, { accessibilityLabel: "Loading content" }));
    expect(spinner.shadowRoot?.querySelectorAll(".bar")).toHaveLength(3);
    expect(spinner.getAttribute("role")).toBe("progressbar");
    expect(spinner.getAttribute("aria-label")).toBe("Loading content");
  });
});

describe("s-modal", () => {
  async function mountModal(setUp: (modal: SModalElement) => void = () => {}): Promise<SModalElement> {
    return mountElement<SModalElement>("s-modal", (modal) => {
      modal.id = "modal";
      Object.assign(modal, { heading: "Changes could not be saved" });
      setUp(modal);
    });
  }

  it("is closed until something shows it", async () => {
    const modal = await mountModal();
    expect(modal.isOpen).toBe(false);
    expect(getComputedStyle(modal).display).toBe("none");
  });

  it("opens and closes through show, hide and toggle, firing show and hide once each", async () => {
    const modal = await mountModal();
    const onShow = vi.fn();
    const onHide = vi.fn();
    modal.addEventListener("show", onShow);
    modal.addEventListener("hide", onHide);
    modal.show();
    modal.show();
    modal.hide();
    modal.hide();
    modal.toggle();
    modal.toggle();
    expect([onShow.mock.calls.length, onHide.mock.calls.length, modal.isOpen]).toEqual([2, 2, false]);
  });

  it("answers the three invoker commands and --auto", async () => {
    const modal = await mountModal();
    sendCommand(modal, "--show");
    expect(modal.isOpen).toBe(true);
    sendCommand(modal, "--hide");
    expect(modal.isOpen).toBe(false);
    sendCommand(modal, "--toggle");
    expect(modal.isOpen).toBe(true);
    sendCommand(modal, "--auto");
    expect(modal.isOpen).toBe(false);
    sendCommand(modal, "--unknown");
    expect(modal.isOpen).toBe(false);
  });

  it("runs the onShow and onHide that a Preact template sets", async () => {
    const onShow = vi.fn();
    const onHide = vi.fn();
    render(h("s-modal", { id: "preact-modal", heading: "Confirm", onShow, onHide }), document.body);
    const modal = findElement<SModalElement>("s-modal");
    modal.show();
    modal.hide();
    expect([onShow.mock.calls.length, onHide.mock.calls.length]).toEqual([1, 1]);
  });

  it("shows its heading, and the default OK button when it has no primary action", async () => {
    const modal = await mountModal();
    expect(modal.shadowRoot?.querySelector(".title")?.textContent).toBe("Changes could not be saved");
    const defaultAction = modal.shadowRoot?.querySelector<HTMLButtonElement>(".default-action");
    expect(defaultAction?.hidden).toBe(false);
    expect(defaultAction?.textContent).toBe("OK");
    modal.show();
    defaultAction?.click();
    expect(modal.isOpen).toBe(false);
  });

  it("hides the default OK button once there is a primary action, and keeps the modal open when it is pressed", async () => {
    const modal = await mountModal((element) => element.append(createChild("s-button", { slot: "primary-action" }, "Save")));
    modal.show();
    expect(modal.shadowRoot?.querySelector<HTMLElement>(".default-action")?.hidden).toBe(true);
    findElement("s-button", modal).click();
    expect(modal.isOpen).toBe(true);
  });

  it("takes the colour of its top bar from the tone of the primary action", async () => {
    const info = await mountModal();
    const critical = await mountModal((element) => element.append(createChild("s-button", { slot: "primary-action", tone: "critical" }, "Delete")));
    expect(info.shadowRoot?.querySelector<HTMLElement>(".bar")?.style.getPropertyValue("--tone-bar")).toBe("");
    expect(critical.shadowRoot?.querySelector<HTMLElement>(".bar")?.style.getPropertyValue("--tone-bar")).toBe("var(--pos-color-critical-text)");
  });

  it("closes from a button inside it that says --hide", async () => {
    const modal = await mountModal((element) => element.append(createChild("s-button", { slot: "secondary-actions", command: "--hide", commandFor: "modal" }, "Cancel")));
    modal.show();
    findElement("s-button", modal).click();
    expect(modal.isOpen).toBe(false);
  });
});
