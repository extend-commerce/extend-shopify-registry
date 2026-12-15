// @vitest-environment jsdom
import { h, render } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { PosElement } from "../../_pos/elements/pos-element";
import { defineExtensionElements } from "./define-extension-elements";
import type { SAnnouncementElement, SDetailsElement } from "./disclosure-elements";

beforeAll(() => defineExtensionElements());

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
  vi.useRealTimers();
});

async function mountDetails(props: Record<string, unknown> = {}): Promise<SDetailsElement> {
  const details = document.createElement("s-details") as SDetailsElement;
  Object.assign(details, props);
  details.innerHTML = "<s-summary>Shipping details</s-summary><s-paragraph>Ships in two days.</s-paragraph>";
  document.body.append(details);
  await details.updateComplete;
  return details;
}

function readBody(details: HTMLElement): HTMLElement {
  const body = details.shadowRoot?.querySelector<HTMLElement>(".body");
  if (!body) throw new Error("No body");
  return body;
}

function clickToggle(details: HTMLElement): void {
  details.shadowRoot?.querySelector<HTMLElement>(".toggle")?.click();
}

describe("s-details", () => {
  it("draws closed, with the summary in the toggle row and the rest in the body", async () => {
    const details = await mountDetails();
    expect(details.isOpen).toBe(false);
    expect(readBody(details).hidden).toBe(true);
    expect(details.querySelector("s-summary")?.getAttribute("slot")).toBe("summary");
    expect(details.shadowRoot?.querySelector(".toggle")?.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens at first draw with defaultOpen, without a toggle event", async () => {
    const seen: string[] = [];
    const details = document.createElement("s-details") as SDetailsElement;
    details.addEventListener("toggle", () => seen.push("toggle"));
    Object.assign(details, { defaultOpen: true });
    document.body.append(details);
    await details.updateComplete;
    expect(details.isOpen).toBe(true);
    expect(seen).toEqual([]);
  });

  it("toggles on a click, firing toggle at once and aftertoggle later, with the old and new state", async () => {
    const details = await mountDetails();
    const seen: string[] = [];
    for (const name of ["toggle", "aftertoggle"]) {
      details.addEventListener(name, (event) => seen.push(`${name}:${Reflect.get(event, "oldState")}>${Reflect.get(event, "newState")}`));
    }
    clickToggle(details);
    expect(seen).toEqual(["toggle:closed>open"]);
    await details.updateComplete;
    expect(readBody(details).hidden).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(seen).toEqual(["toggle:closed>open", "aftertoggle:closed>open"]);
    clickToggle(details);
    expect(seen.at(-1)).toBe("toggle:open>closed");
  });

  it("follows the open property whenever it changes", async () => {
    const details = await mountDetails({ open: true });
    expect(details.isOpen).toBe(true);
    Reflect.set(details, "open", false);
    await details.updateComplete;
    expect(details.isOpen).toBe(false);
    expect(readBody(details).hidden).toBe(true);
  });

  it("reaches a Preact onToggle listener", async () => {
    const onToggle = vi.fn();
    render(h("s-details", { onToggle }, h("s-summary", null, "More")), document.body);
    const details = document.body.querySelector("s-details") as SDetailsElement;
    await details.updateComplete;
    clickToggle(details);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("fires aftertoggle at once when toggleTransition is none, and after the motion when it is auto", async () => {
    vi.useFakeTimers();
    const details = await mountDetails({ toggleTransition: "auto" });
    details.style.setProperty("--ext-motion-fast", "150ms");
    const seen: string[] = [];
    details.addEventListener("aftertoggle", () => seen.push("after"));
    clickToggle(details);
    vi.advanceTimersByTime(149);
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual(["after"]);
    Reflect.set(details, "toggleTransition", "none");
    await details.updateComplete;
    clickToggle(details);
    vi.advanceTimersByTime(0);
    expect(seen).toEqual(["after", "after"]);
  });
});

describe("s-announcement", () => {
  async function mountAnnouncement(): Promise<SAnnouncementElement & PosElement> {
    const announcement = document.createElement("s-announcement") as SAnnouncementElement & PosElement;
    announcement.textContent = "Your order is on its way";
    document.body.append(announcement);
    await announcement.updateComplete;
    return announcement;
  }

  it("fires dismiss and toggle and hides itself when the close button is pressed", async () => {
    const announcement = await mountAnnouncement();
    const seen: string[] = [];
    for (const name of ["dismiss", "toggle", "aftertoggle"]) announcement.addEventListener(name, (event) => seen.push(`${name}:${Reflect.get(event, "newState") ?? ""}`));
    announcement.shadowRoot?.querySelector<HTMLElement>(".dismiss")?.click();
    expect(seen).toEqual(["dismiss:", "toggle:closed"]);
    expect(announcement.hasAttribute("data-dismissed")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(seen).toEqual(["dismiss:", "toggle:closed", "aftertoggle:closed"]);
  });

  it("dismisses from the dismiss method, once", async () => {
    const announcement = await mountAnnouncement();
    const seen: string[] = [];
    announcement.addEventListener("dismiss", () => seen.push("dismiss"));
    announcement.dismiss();
    announcement.dismiss();
    expect(seen).toEqual(["dismiss"]);
    expect(typeof announcement.dismiss).toBe("function");
  });

  it("labels the close button", async () => {
    const announcement = await mountAnnouncement();
    expect(announcement.shadowRoot?.querySelector(".dismiss")?.getAttribute("aria-label")).toBe("Dismiss");
  });
});
