// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { runCommand } from "../../_pos/elements/command-target";
import type { PosElement } from "../../_pos/elements/pos-element";
import type { SClipboardItemElement } from "./chip-elements";
import { defineExtensionElements } from "./define-extension-elements";

beforeAll(() => defineExtensionElements());

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function mount<T extends PosElement>(tag: string, props: Record<string, unknown> = {}, parent: HTMLElement = document.body): Promise<T> {
  const element = document.createElement(tag) as T;
  Object.assign(element, props);
  parent.append(element);
  await element.updateComplete;
  return element;
}

function query(element: PosElement, selector: string): HTMLElement {
  const found = element.shadowRoot?.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`No ${selector}`);
  return found;
}

async function settle(element: PosElement): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await element.updateComplete;
}

describe("s-chip", () => {
  it("shows the graphic slot only when a graphic is given", async () => {
    const chip = await mount("s-chip");
    expect(query(chip, ".graphic").hidden).toBe(true);
    const icon = document.createElement("s-icon");
    icon.slot = "graphic";
    chip.append(icon);
    await settle(chip);
    expect(query(chip, ".graphic").hidden).toBe(false);
  });
});

describe("s-clickable-chip", () => {
  it("draws a button, and a link when href is set", async () => {
    const chip = await mount("s-clickable-chip");
    expect(query(chip, ".control").localName).toBe("button");
    Reflect.set(chip, "href", "https://example.test/orders");
    await chip.updateComplete;
    const link = query(chip, ".control");
    expect([link.localName, link.getAttribute("href")]).toEqual(["a", "https://example.test/orders"]);
    Reflect.set(chip, "href", undefined);
    await chip.updateComplete;
    expect(query(chip, ".control").localName).toBe("button");
  });

  it("keeps the text inside the control when it swaps to a link", async () => {
    const chip = await mount("s-clickable-chip", { href: "https://example.test" });
    expect(query(chip, ".control .label slot")).not.toBeNull();
  });

  it("shows the remove button only when it is removable", async () => {
    const chip = await mount("s-clickable-chip");
    expect((query(chip, ".remove") as HTMLButtonElement).hidden).toBe(true);
    Reflect.set(chip, "removable", true);
    await chip.updateComplete;
    expect((query(chip, ".remove") as HTMLButtonElement).hidden).toBe(false);
  });

  it("fires remove, then hides itself, then fires afterhide", async () => {
    const chip = await mount("s-clickable-chip", { removable: true });
    const seen: string[] = [];
    for (const name of ["remove", "afterhide"]) chip.addEventListener(name, () => seen.push(name));
    query(chip, ".remove").click();
    expect(seen).toEqual(["remove"]);
    expect(chip.hidden).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(seen).toEqual(["remove", "afterhide"]);
  });

  it("fires afterhide when the app hides it, and not when it is shown", async () => {
    const chip = await mount("s-clickable-chip");
    const afterHide = vi.fn();
    chip.addEventListener("afterhide", afterHide);
    chip.hidden = true;
    await new Promise((resolve) => setTimeout(resolve, 0));
    chip.hidden = false;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(afterHide).toHaveBeenCalledTimes(1);
  });

  it("does not fire a press, and cannot be removed, while disabled", async () => {
    const chip = await mount("s-clickable-chip", { disabled: true, removable: true });
    const pressed = vi.fn();
    chip.addEventListener("click", pressed);
    chip.click();
    expect(pressed).not.toHaveBeenCalled();
    expect((query(chip, ".remove") as HTMLButtonElement).disabled).toBe(true);
    expect((query(chip, ".control") as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("s-clipboard-item", () => {
  function stubClipboard(writeText: (text: string) => Promise<void>): void {
    vi.stubGlobal("navigator", { clipboard: { writeText } });
  }

  it("is not drawn", async () => {
    const item = await mount("s-clipboard-item", { text: "ORDER-1" });
    expect(getComputedStyle(item).display).toBe("none");
  });

  it("copies its text and fires copy when a button points at it with --copy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    const item = await mount("s-clipboard-item", { id: "code", text: "ORDER-1" });
    const copied = vi.fn();
    item.addEventListener("copy", copied);
    const button = document.createElement("button");
    document.body.append(button);
    runCommand(button, "--copy", "code");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(writeText).toHaveBeenCalledWith("ORDER-1");
    expect(copied).toHaveBeenCalledTimes(1);
  });

  it("fires copyerror, and not copy, when the clipboard refuses", async () => {
    stubClipboard(() => Promise.reject(new Error("Not allowed")));
    const item = await mount("s-clipboard-item", { id: "code", text: "ORDER-1" });
    const seen: string[] = [];
    for (const name of ["copy", "copyerror"]) item.addEventListener(name, () => seen.push(name));
    runCommand(document.body, "--copy", "code");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(seen).toEqual(["copyerror"]);
  });

  it("fires copyerror when the page has no clipboard at all", async () => {
    vi.stubGlobal("navigator", {});
    const item = await mount<SClipboardItemElement>("s-clipboard-item", { id: "code", text: "x" });
    const failed = vi.fn();
    item.addEventListener("copyerror", failed);
    await item.copyToClipboard();
    expect(failed).toHaveBeenCalledTimes(1);
  });

  it("is reached from a real button through commandFor", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    await mount("s-clipboard-item", { id: "code", text: "ORDER-2" });
    const button = await mount("s-button", { commandFor: "code", command: "--copy" });
    query(button, ".control").click();
    expect(writeText).toHaveBeenCalledWith("ORDER-2");
  });
});

describe("s-avatar", () => {
  it("shows the initials, capped at two letters and upper case, until there is a picture", async () => {
    const avatar = await mount("s-avatar", { initials: "abc", alt: "Ada Lovelace", size: "large" });
    expect(query(avatar, ".initials").textContent).toBe("AB");
    expect(query(avatar, ".initials").hidden).toBe(false);
    expect(query(avatar, ".picture").hidden).toBe(true);
    expect([avatar.getAttribute("role"), avatar.getAttribute("aria-label"), avatar.dataset.size]).toEqual(["img", "Ada Lovelace", "large"]);
  });

  it("shows the picture and fires load once it loads", async () => {
    const avatar = await mount("s-avatar", { src: "https://example.test/ada.png", initials: "AL" });
    const loaded = vi.fn();
    avatar.addEventListener("load", loaded);
    query(avatar, ".picture").dispatchEvent(new Event("load"));
    expect(loaded).toHaveBeenCalledTimes(1);
    expect([query(avatar, ".picture").hidden, query(avatar, ".initials").hidden]).toEqual([false, true]);
  });

  it("falls back to the initials and fires error when the picture fails", async () => {
    const avatar = await mount("s-avatar", { src: "https://example.test/gone.png", initials: "AL" });
    const failed = vi.fn();
    avatar.addEventListener("error", failed);
    query(avatar, ".picture").dispatchEvent(new Event("error"));
    expect(failed).toHaveBeenCalledTimes(1);
    expect([query(avatar, ".picture").hidden, query(avatar, ".initials").hidden]).toEqual([true, false]);
  });

  it("goes back to the initials when the picture is removed", async () => {
    const avatar = await mount("s-avatar", { src: "https://example.test/ada.png", initials: "AL" });
    query(avatar, ".picture").dispatchEvent(new Event("load"));
    Reflect.set(avatar, "src", undefined);
    await avatar.updateComplete;
    expect(query(avatar, ".initials").hidden).toBe(false);
  });
});

describe("s-button-group", () => {
  it("lays the secondary actions before the primary action", async () => {
    const group = await mount("s-button-group");
    const names = Array.from(group.shadowRoot?.querySelectorAll("slot") ?? []).map((slot) => slot.name);
    expect(names).toEqual(["secondary-actions", "primary-action", ""]);
  });
});
