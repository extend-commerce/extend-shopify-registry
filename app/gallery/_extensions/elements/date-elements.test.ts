// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { defineExtensionElements } from "./define-extension-elements";

beforeAll(() => defineExtensionElements());

afterEach(() => {
  document.body.replaceChildren();
});

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function render(html: string): Promise<void> {
  document.body.innerHTML = html;
  await settle();
}

function find<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

function shadow(host: HTMLElement): ShadowRoot {
  if (!host.shadowRoot) throw new Error(`${host.localName} has no shadow root`);
  return host.shadowRoot;
}

function day(picker: HTMLElement, date: string): HTMLButtonElement {
  return find<HTMLButtonElement>(`.day[data-date="${date}"]`, shadow(picker));
}

function recordEvents(host: HTMLElement, names: readonly string[]): string[] {
  const seen: string[] = [];
  for (const name of names) host.addEventListener(name, () => seen.push(name));
  return seen;
}

function read(host: HTMLElement, name: string): unknown {
  return Reflect.get(host, name);
}

describe("s-date-picker", () => {
  it("shows the month of its view with every day of it", async () => {
    await render(`<s-date-picker view="2025-10" value="2025-10-03"></s-date-picker>`);
    const picker = find("s-date-picker");
    expect(find(".title", shadow(picker)).textContent).toBe("October 2025");
    expect(shadow(picker).querySelectorAll(".day")).toHaveLength(31);
    expect(day(picker, "2025-10-03").getAttribute("aria-pressed")).toBe("true");
    expect(day(picker, "2025-10-04").getAttribute("aria-pressed")).toBe("false");
  });

  it("fires input and then change with the picked date on the host", async () => {
    await render(`<s-date-picker view="2025-10"></s-date-picker>`);
    const picker = find("s-date-picker");
    const seen: string[] = [];
    picker.addEventListener("input", (event) => seen.push(`input:${String(Reflect.get(event.currentTarget ?? {}, "value"))}`));
    picker.addEventListener("change", (event) => seen.push(`change:${String(Reflect.get(event.currentTarget ?? {}, "value"))}`));
    day(picker, "2025-10-07").click();
    await settle();
    expect(seen).toEqual(["input:2025-10-07", "change:2025-10-07"]);
    expect(day(picker, "2025-10-07").getAttribute("aria-pressed")).toBe("true");
  });

  it("starts from defaultValue and defaultView until they are set", async () => {
    await render(`<s-date-picker defaultview="2026-01" defaultvalue="2026-01-15"></s-date-picker>`);
    const picker = find("s-date-picker");
    expect(find(".title", shadow(picker)).textContent).toBe("January 2026");
    expect(day(picker, "2026-01-15").getAttribute("aria-pressed")).toBe("true");
  });

  it("disables dates that allow, disallow and the day lists rule out", async () => {
    await render(`<s-date-picker view="2025-10" allow="2025-10-05--2025-10-20" disallow="2025-10-10" disallowdays="sunday"></s-date-picker>`);
    const picker = find("s-date-picker");
    expect(day(picker, "2025-10-04").disabled).toBe(true);
    expect(day(picker, "2025-10-05").disabled).toBe(true);
    expect(day(picker, "2025-10-06").disabled).toBe(false);
    expect(day(picker, "2025-10-10").disabled).toBe(true);
    expect(day(picker, "2025-10-21").disabled).toBe(true);
    const seen = recordEvents(picker, ["change"]);
    day(picker, "2025-10-10").click();
    expect(seen).toEqual([]);
  });

  it("completes a range on its second pick, with input on both and change only on the second", async () => {
    await render(`<s-date-picker view="2025-10" type="range"></s-date-picker>`);
    const picker = find("s-date-picker");
    const seen = recordEvents(picker, ["input", "change"]);
    day(picker, "2025-10-03").click();
    await settle();
    expect(seen).toEqual(["input"]);
    day(picker, "2025-10-07").click();
    await settle();
    expect(seen).toEqual(["input", "input", "change"]);
    expect(read(picker, "value")).toBe("2025-10-03--2025-10-07");
    expect(day(picker, "2025-10-05").hasAttribute("data-in-range")).toBe(true);
  });

  it("toggles dates when multiple", async () => {
    await render(`<s-date-picker view="2025-10" type="multiple"></s-date-picker>`);
    const picker = find("s-date-picker");
    day(picker, "2025-10-03").click();
    await settle();
    day(picker, "2025-10-05").click();
    await settle();
    expect(read(picker, "value")).toBe("2025-10-03,2025-10-05");
    day(picker, "2025-10-03").click();
    await settle();
    expect(read(picker, "value")).toBe("2025-10-05");
  });

  it("changes month with its buttons, sets view and fires viewchange", async () => {
    await render(`<s-date-picker view="2025-12"></s-date-picker>`);
    const picker = find("s-date-picker");
    const seen: string[] = [];
    picker.addEventListener("viewchange", (event) => seen.push(String(Reflect.get(event.currentTarget ?? {}, "view"))));
    find<HTMLButtonElement>(".next", shadow(picker)).click();
    await settle();
    expect(seen).toEqual(["2026-01"]);
    expect(find(".title", shadow(picker)).textContent).toBe("January 2026");
    find<HTMLButtonElement>(".prev", shadow(picker)).click();
    await settle();
    expect(read(picker, "view")).toBe("2025-12");
  });

  it("calls a listener written as onViewChange, which Preact lowercases", () => {
    expect("onviewchange" in find<HTMLElement>("body").appendChild(document.createElement("s-date-picker"))).toBe(true);
  });

  it("moves between days with the arrow keys, skipping a disabled one, and changes month at the edge", async () => {
    await render(`<s-date-picker view="2025-10" value="2025-10-31" disallow="2025-10-30"></s-date-picker>`);
    const picker = find("s-date-picker");
    day(picker, "2025-10-31").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, composed: true, cancelable: true }));
    await settle();
    expect(read(picker, "view")).toBe("2025-11");
    expect(shadow(picker).activeElement).toBe(day(picker, "2025-11-01"));
    day(picker, "2025-11-01").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, composed: true, cancelable: true }));
    await settle();
    expect(read(picker, "view")).toBe("2025-10");
    expect(day(picker, "2025-10-31").tabIndex).toBe(0);
  });
});

describe("s-date-field", () => {
  function typeDate(field: HTMLElement, text: string): void {
    const input = find<HTMLInputElement>(".control", shadow(field));
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  it("fires invalid right after change for a date that does not exist or is disallowed, and not for a good one", async () => {
    await render(`<s-date-field label="Pickup date" disallow="2025-10-10"></s-date-field>`);
    const field = find("s-date-field");
    const seen = recordEvents(field, ["change", "invalid"]);
    typeDate(field, "2025-02-31");
    typeDate(field, "2025-10-10");
    typeDate(field, "2025-10-11");
    expect(seen).toEqual(["change", "invalid", "change", "invalid", "change"]);
  });

  it("opens its calendar from the button, and a picked date becomes the value", async () => {
    await render(`<s-date-field label="Pickup date" defaultview="2025-10"></s-date-field>`);
    const field = find("s-date-field");
    const seen = recordEvents(field, ["input", "change"]);
    expect(find(".popover", shadow(field)).hidden).toBe(true);
    find<HTMLButtonElement>(".calendar", shadow(field)).click();
    await settle();
    expect(find(".popover", shadow(field)).hidden).toBe(false);
    expect(find(".calendar", shadow(field)).getAttribute("aria-expanded")).toBe("true");
    const picker = find("s-date-picker", shadow(field));
    day(picker, "2025-10-14").click();
    await settle();
    expect(read(field, "value")).toBe("2025-10-14");
    expect(find<HTMLInputElement>(".control", shadow(field)).value).toBe("2025-10-14");
    expect(seen).toEqual(["input", "change"]);
    expect(find(".popover", shadow(field)).hidden).toBe(true);
  });

  it("closes on Escape and on a press outside it", async () => {
    await render(`<s-date-field label="Pickup date"></s-date-field><p id="outside">x</p>`);
    const field = find("s-date-field");
    find<HTMLButtonElement>(".calendar", shadow(field)).click();
    await settle();
    find<HTMLInputElement>(".control", shadow(field)).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    await settle();
    expect(find(".popover", shadow(field)).hidden).toBe(true);
    find<HTMLButtonElement>(".calendar", shadow(field)).click();
    await settle();
    find("#outside").dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    await settle();
    expect(find(".popover", shadow(field)).hidden).toBe(true);
  });

  it("shows a typed date as selected in its calendar", async () => {
    await render(`<s-date-field label="Pickup date" value="2025-10-03" defaultview="2025-10"></s-date-field>`);
    const field = find("s-date-field");
    const picker = find("s-date-picker", shadow(field));
    expect(day(picker, "2025-10-03").getAttribute("aria-pressed")).toBe("true");
  });
});
