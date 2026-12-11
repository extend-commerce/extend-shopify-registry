// @vitest-environment jsdom
import { h, render } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { definePosElements } from "./define-pos-elements";
import { PICKER_DISMISS_EVENT, type PickerBase } from "./form-picker-base";
import { PosElement } from "./pos-element";

beforeAll(() => definePosElements());

afterEach(() => {
  document.body.replaceChildren();
});

async function mount<T extends PosElement>(tag: string, setUp: (element: T) => void = () => {}): Promise<T> {
  const element = document.createElement(tag) as T;
  setUp(element);
  document.body.append(element);
  await element.updateComplete;
  return element;
}

async function settle(...elements: (Element | null)[]): Promise<void> {
  await Promise.all(elements.map((element) => (element instanceof PosElement ? element.updateComplete : undefined)));
}

function query<T extends HTMLElement = HTMLElement>(element: HTMLElement, selector: string): T {
  const found = element.shadowRoot?.querySelector<T>(selector);
  if (!found) throw new Error(`No ${selector} in <${element.localName}>`);
  return found;
}

function queryAll<T extends HTMLElement = HTMLElement>(element: HTMLElement, selector: string): T[] {
  return [...(element.shadowRoot?.querySelectorAll<T>(selector) ?? [])];
}

function type(control: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  control.value = text;
  control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
}

function recordEvents(element: HTMLElement, names: string[]): string[] {
  const seen: string[] = [];
  for (const name of names) element.addEventListener(name, () => seen.push(name));
  return seen;
}

describe("text fields", () => {
  it("shows the label with a (required) hint, the details and the error", async () => {
    const field = await mount("s-text-field", (element) => Object.assign(element, { label: "Store name", required: true, details: "Shown on receipts", error: "Name is taken" }));
    expect(query(field, ".label-text").textContent).toBe("Store name");
    expect(query(field, ".hint").textContent).toBe(" (required)");
    expect(query(field, ".details").textContent).toBe("Shown on receipts");
    expect(query(field, ".error").textContent).toBe("Name is taken");
    expect(field.hasAttribute("data-invalid")).toBe(true);
  });

  it("hides the label, the hint, the details and the error when they are not set", async () => {
    const field = await mount("s-text-field");
    expect(["label", "details", "error"].map((name) => query(field, `.${name}`).hidden)).toEqual([true, true, true]);
    expect(field.hasAttribute("data-invalid")).toBe(false);
  });

  it("keeps its value as a property that starts empty", async () => {
    const field = await mount<PosElement & { value: string }>("s-text-field", (element) => Object.assign(element, { value: "Snowdevil" }));
    expect(query<HTMLInputElement>(field, ".control").value).toBe("Snowdevil");
    expect(field.value).toBe("Snowdevil");
    expect((await mount<PosElement & { value: string }>("s-text-field")).value).toBe("");
  });

  it("updates the value property before it fires input, and fires change from the control's change", async () => {
    const field = await mount<PosElement & { value: string }>("s-text-field");
    const valuesSeen: string[] = [];
    field.addEventListener("input", (event) => valuesSeen.push((event.currentTarget as typeof field).value));
    const events = recordEvents(field, ["change"]);
    const control = query<HTMLInputElement>(field, ".control");
    type(control, "Snow");
    control.dispatchEvent(new Event("change"));
    expect(valuesSeen).toEqual(["Snow"]);
    expect(events).toEqual(["change"]);
  });

  it("reaches a Preact handler with the new value on the element", async () => {
    const onInput = vi.fn((event: Event) => (event.currentTarget as unknown as { value: string }).value);
    const onChange = vi.fn();
    render(h("s-text-field", { label: "Store name", value: "Snow", onInput, onChange }), document.body);
    const field = document.querySelector<HTMLElement>("s-text-field");
    if (!field) throw new Error("The field was not rendered");
    await settle(field);
    const control = query<HTMLInputElement>(field, ".control");
    expect(control.value).toBe("Snow");
    type(control, "Snowdevil");
    control.dispatchEvent(new Event("change"));
    expect(onInput).toHaveReturnedWith("Snowdevil");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("passes placeholder, maxLength and disabled to the control", async () => {
    const field = await mount("s-text-field", (element) => Object.assign(element, { placeholder: "Enter SKU", maxLength: 20, disabled: true }));
    const control = query<HTMLInputElement>(field, ".control");
    expect([control.placeholder, control.maxLength, control.disabled]).toEqual(["Enter SKU", 20, true]);
    expect(field.hasAttribute("data-disabled")).toBe(true);
  });

  it("shows the accessory slot only when something is slotted", async () => {
    const empty = await mount("s-text-field");
    expect(query(empty, ".accessory").hidden).toBe(true);
    const withButton = await mount("s-text-field", (element) => {
      const button = document.createElement("s-text");
      button.slot = "accessory";
      element.append(button);
    });
    await withButton.updateComplete;
    expect(query(withButton, ".accessory").hidden).toBe(false);
  });

  it("makes the email field a text control for email addresses", async () => {
    const field = await mount("s-email-field", (element) => Object.assign(element, { label: "Email", value: "snowdevil@shopify.com" }));
    expect(query<HTMLInputElement>(field, ".control").inputMode).toBe("email");
    expect(query<HTMLInputElement>(field, ".control").value).toBe("snowdevil@shopify.com");
  });

  it("makes the text area two rows tall unless it is told otherwise", async () => {
    const standard = await mount("s-text-area", (element) => Object.assign(element, { label: "Shipping address" }));
    const tall = await mount("s-text-area", (element) => Object.assign(element, { rows: 5 }));
    expect(query<HTMLTextAreaElement>(standard, ".control").rows).toBe(2);
    expect(query<HTMLTextAreaElement>(tall, ".control").rows).toBe(5);
  });

  it("throws on a property value the types do not allow", () => {
    const number = document.createElement("s-number-field");
    expect(() => Reflect.set(number, "controls", "slider")).toThrow(RangeError);
    expect(() => Reflect.set(number, "inputMode", "email")).toThrow(RangeError);
  });
});

describe("s-search-field", () => {
  it("has a magnifier and no label, and shows the clear button only when there is a value", async () => {
    const field = await mount("s-search-field", (element) => Object.assign(element, { placeholder: "Search" }));
    expect(query(field, ".icon")).toBeTruthy();
    expect(field.shadowRoot?.querySelector(".label")).toBeNull();
    expect(query(field, ".clear").hidden).toBe(true);
    Object.assign(field, { value: "boards" });
    await field.updateComplete;
    expect(query(field, ".clear").hidden).toBe(false);
  });

  it("clears the value and fires input and change when the clear button is pressed", async () => {
    const field = await mount<PosElement & { value: string }>("s-search-field", (element) => Object.assign(element, { value: "boards" }));
    const events = recordEvents(field, ["input", "change"]);
    query<HTMLButtonElement>(field, ".clear").click();
    expect(field.value).toBe("");
    expect(events).toEqual(["input", "change"]);
  });
});

describe("s-number-field", () => {
  it("keeps only digits, a minus sign and one decimal point as the user types", async () => {
    const field = await mount<PosElement & { value: string }>("s-number-field");
    const control = query<HTMLInputElement>(field, ".control");
    type(control, "-12.5abc.6");
    expect(field.value).toBe("-12.56");
    expect(control.value).toBe("-12.56");
  });

  it("keeps whole numbers only for the numeric input mode", async () => {
    const field = await mount<PosElement & { value: string }>("s-number-field", (element) => Object.assign(element, { inputMode: "numeric" }));
    type(query<HTMLInputElement>(field, ".control"), "12.5");
    expect(field.value).toBe("125");
    expect(query<HTMLInputElement>(field, ".control").inputMode).toBe("numeric");
  });

  it("holds the value inside min and max once the user has finished editing", async () => {
    const field = await mount<PosElement & { value: string }>("s-number-field", (element) => Object.assign(element, { min: 1, max: 100 }));
    const control = query<HTMLInputElement>(field, ".control");
    type(control, "250");
    control.dispatchEvent(new Event("change"));
    expect(field.value).toBe("100");
  });

  it("draws a stepper without label or details, and always holds a number", async () => {
    const field = await mount<PosElement & { value: string }>("s-number-field", (element) => Object.assign(element, { controls: "stepper", label: "Quantity", min: 1, max: 3 }));
    await field.updateComplete;
    expect(field.hasAttribute("data-stepper")).toBe(true);
    expect(field.value).toBe("1");
    expect(query<HTMLButtonElement>(field, ".decrease").disabled).toBe(true);
  });

  it("steps by one with input then change, and stops at the bounds", async () => {
    const field = await mount<PosElement & { value: string }>("s-number-field", (element) => Object.assign(element, { controls: "stepper", value: "2", min: 1, max: 3 }));
    const events = recordEvents(field, ["input", "change"]);
    query<HTMLButtonElement>(field, ".increase").click();
    expect(field.value).toBe("3");
    query<HTMLButtonElement>(field, ".increase").click();
    expect(field.value).toBe("3");
    expect(events).toEqual(["input", "change"]);
    await field.updateComplete;
    expect(query<HTMLButtonElement>(field, ".increase").disabled).toBe(true);
    query<HTMLButtonElement>(field, ".decrease").click();
    expect(field.value).toBe("2");
  });
});

describe("s-switch", () => {
  async function toggle(element: PosElement): Promise<void> {
    query<HTMLInputElement>(element, ".input").click();
    await element.updateComplete;
  }

  it("starts from defaultChecked and then follows the user", async () => {
    const field = await mount<PosElement & { checked: boolean }>("s-switch", (element) => Object.assign(element, { defaultChecked: true }));
    expect(field.checked).toBe(true);
    expect(query<HTMLInputElement>(field, ".input").checked).toBe(true);
    await toggle(field);
    expect(field.checked).toBe(false);
  });

  it("is off when neither checked nor defaultChecked is set", async () => {
    const field = await mount<PosElement & { checked: boolean }>("s-switch");
    expect(field.checked).toBe(false);
  });

  it("fires input and change once each, with checked already updated", async () => {
    const field = await mount<PosElement & { checked: boolean }>("s-switch", (element) => Object.assign(element, { label: "Enable email notifications" }));
    const seen: string[] = [];
    for (const name of ["input", "change"]) field.addEventListener(name, (event) => seen.push(`${name}:${(event.currentTarget as typeof field).checked}`));
    await toggle(field);
    expect(seen).toEqual(["input:true", "change:true"]);
  });

  it("shows the label and details, and hides a label that is only for assistive technology", async () => {
    const visible = await mount("s-switch", (element) => Object.assign(element, { label: "Notifications", details: "By email" }));
    expect([query(visible, ".label").textContent, query(visible, ".details").textContent]).toEqual(["Notifications", "By email"]);
    const exclusive = await mount("s-switch", (element) => Object.assign(element, { label: "Notifications", labelAccessibilityVisibility: "exclusive" }));
    expect(query(exclusive, ".label").hidden).toBe(true);
    expect(query<HTMLInputElement>(exclusive, ".input").getAttribute("aria-label")).toBe("Notifications");
  });

  it("has no text block when it has no label, details or error", async () => {
    expect(query(await mount("s-switch"), ".text").hidden).toBe(true);
  });
});

describe("s-choice-list", () => {
  async function mountList(markup: string, setUp: (list: PosElement) => void = () => {}): Promise<PosElement> {
    const list = await mount("s-choice-list", (element) => {
      element.innerHTML = markup;
      setUp(element);
    });
    await list.updateComplete;
    return list;
  }

  const SIZES = `<s-choice value="s" selected>Small</s-choice><s-choice value="m">Medium</s-choice><s-choice value="l" disabled>Large</s-choice>`;

  function clickChoice(list: PosElement, value: string): void {
    list.querySelector<HTMLElement>(`s-choice[value="${value}"]`)?.click();
  }

  it("takes the selected choice as its values when no values were set", async () => {
    const list = await mountList(SIZES);
    expect(Reflect.get(list, "values")).toEqual(["s"]);
  });

  it("selects one choice at a time, fires input then change, and reports the new values", async () => {
    const list = await mountList(SIZES);
    const seen: unknown[] = [];
    for (const name of ["input", "change"]) list.addEventListener(name, (event) => seen.push([name, Reflect.get(event.currentTarget as PosElement, "values")]));
    clickChoice(list, "m");
    await list.updateComplete;
    expect(seen).toEqual([["input", ["m"]], ["change", ["m"]]]);
    expect(list.querySelector("s-choice[value=s]")?.hasAttribute("data-selected")).toBe(false);
    await settle(list.querySelector("s-choice[value=m]"));
    expect(list.querySelector("s-choice[value=m]")?.hasAttribute("data-selected")).toBe(true);
  });

  it("does nothing when the chosen radio is pressed again or a disabled choice is pressed", async () => {
    const list = await mountList(SIZES);
    const events = recordEvents(list, ["change"]);
    clickChoice(list, "s");
    clickChoice(list, "l");
    expect(events).toEqual([]);
    expect(Reflect.get(list, "values")).toEqual(["s"]);
  });

  it("lets several be chosen when multiple is set, and toggles each", async () => {
    const list = await mountList(SIZES, (element) => Object.assign(element, { multiple: true }));
    clickChoice(list, "m");
    expect(Reflect.get(list, "values")).toEqual(["s", "m"]);
    clickChoice(list, "s");
    expect(Reflect.get(list, "values")).toEqual(["m"]);
  });

  it("applies values that were set before its choices existed, as Preact sets them", async () => {
    const list = document.createElement("s-choice-list");
    Reflect.set(list, "multiple", true);
    Reflect.set(list, "values", ["small", "medium"]);
    list.innerHTML = `<s-choice value="small">Small</s-choice><s-choice value="medium">Medium</s-choice><s-choice value="large">Large</s-choice>`;
    document.body.append(list);
    await settle(list, ...list.querySelectorAll("s-choice"));
    expect([...list.querySelectorAll("s-choice")].map((choice) => choice.hasAttribute("data-selected"))).toEqual([true, true, false]);
  });

  it("draws radios for one choice and checkboxes for several", async () => {
    const single = await mountList(SIZES);
    const multiple = await mountList(SIZES, (element) => Object.assign(element, { multiple: true }));
    await settle(...single.querySelectorAll("s-choice"), ...multiple.querySelectorAll("s-choice"));
    expect(single.querySelector("s-choice")?.getAttribute("role")).toBe("radio");
    expect(multiple.querySelector("s-choice")?.getAttribute("role")).toBe("checkbox");
    expect(multiple.querySelector("s-choice")?.hasAttribute("data-multiple")).toBe(true);
  });

  it("is a card on its own and flat inside a section", async () => {
    const bare = await mountList(SIZES);
    expect(bare.hasAttribute("data-flat")).toBe(false);
    document.body.innerHTML = `<s-section heading="Pick one"><s-choice-list id="inner"><s-choice value="a">A</s-choice></s-choice-list></s-section>`;
    const inner = document.getElementById("inner") as PosElement;
    await inner.updateComplete;
    expect(inner.hasAttribute("data-flat")).toBe(true);
  });

  it("spaces its rows like a section when it sits in a scroll box", async () => {
    document.body.innerHTML = `<s-scroll-box><s-choice-list id="inner"><s-choice value="a">A</s-choice></s-choice-list></s-scroll-box>`;
    const inner = document.getElementById("inner");
    await settle(inner);
    expect(inner?.hasAttribute("data-roomy")).toBe(true);
    expect(inner?.hasAttribute("data-flat")).toBe(false);
  });

  it("toggles with the keyboard", async () => {
    const list = await mountList(SIZES);
    list.querySelector("s-choice[value=m]")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(Reflect.get(list, "values")).toEqual(["m"]);
  });
});

describe("s-date-picker", () => {
  function readDayLabels(picker: PosElement): string[] {
    return queryAll(picker, ".grid .day").map((day) => day.textContent ?? "");
  }

  async function open(setUp: (element: PosElement) => void = () => {}): Promise<PosElement & PickerBase & { value: string }> {
    const picker = await mount<PosElement & PickerBase & { value: string }>("s-date-picker", setUp);
    picker.show();
    await picker.updateComplete;
    return picker;
  }

  it("is hidden until a --show command arrives, and --hide closes it", async () => {
    const picker = await mount<PosElement & PickerBase>("s-date-picker", (element) => Object.assign(element, { value: "2025-10-08" }));
    expect(picker.hasAttribute("data-open")).toBe(false);
    const sent = recordEvents(picker, ["focus", "blur"]);
    picker.dispatchEvent(Object.assign(new Event("command"), { command: "--show" }));
    expect(picker.hasAttribute("data-open")).toBe(true);
    picker.dispatchEvent(Object.assign(new Event("command"), { command: "--hide" }));
    expect(picker.hasAttribute("data-open")).toBe(false);
    expect(sent).toEqual(["focus", "blur"]);
  });

  it("draws the month of its value with the weekday row, as in Shopify's image", async () => {
    const picker = await open((element) => Object.assign(element, { value: "2025-10-08" }));
    expect(query(picker, ".title-text").textContent).toBe("October 2025");
    expect(queryAll(picker, ".weekday").map((cell) => cell.textContent)).toEqual(["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]);
    expect(queryAll(picker, ".grid .day").filter((cell) => cell.tagName === "BUTTON")).toHaveLength(31);
    expect(queryAll(picker, "[aria-pressed=true]").map((cell) => cell.textContent)).toEqual(["8"]);
  });

  it("sets the value and fires input then change when a day is chosen, and change only for a different day", async () => {
    const picker = await open((element) => Object.assign(element, { value: "2025-10-08" }));
    const events = recordEvents(picker, ["input", "change"]);
    const dayButtons = queryAll<HTMLButtonElement>(picker, ".grid button.day");
    dayButtons[14].click();
    expect(picker.value).toBe("2025-10-15");
    await picker.updateComplete;
    queryAll<HTMLButtonElement>(picker, ".grid button.day")[14].click();
    expect(events).toEqual(["input", "change", "input"]);
  });

  it("moves between months with the arrows and chooses a day there", async () => {
    const picker = await open((element) => Object.assign(element, { value: "2025-10-08" }));
    query<HTMLButtonElement>(picker, ".next").click();
    await picker.updateComplete;
    expect(query(picker, ".title-text").textContent).toBe("November 2025");
    expect(readDayLabels(picker).filter((label) => label !== "")).toHaveLength(30);
    queryAll<HTMLButtonElement>(picker, ".grid button.day")[0].click();
    expect(picker.value).toBe("2025-11-01");
  });

  it("opens a month list from the title and returns to the days", async () => {
    const picker = await open((element) => Object.assign(element, { value: "2025-10-08" }));
    query<HTMLButtonElement>(picker, ".title").click();
    await picker.updateComplete;
    expect(queryAll(picker, ".month")).toHaveLength(12);
    queryAll<HTMLButtonElement>(picker, ".month")[1].click();
    await picker.updateComplete;
    expect(query(picker, ".title-text").textContent).toBe("February 2025");
  });

  it("puts the old value back on CANCEL, and keeps the new one on OK", async () => {
    const picker = await open((element) => Object.assign(element, { value: "2025-10-08" }));
    queryAll<HTMLButtonElement>(picker, ".grid button.day")[14].click();
    query<HTMLButtonElement>(picker, ".cancel").click();
    expect(picker.value).toBe("2025-10-08");
    expect(picker.hasAttribute("data-open")).toBe(false);
    picker.show();
    queryAll<HTMLButtonElement>(picker, ".grid button.day")[14].click();
    const dismissed: unknown[] = [];
    picker.addEventListener(PICKER_DISMISS_EVENT, (event) => dismissed.push((event as CustomEvent).detail));
    query<HTMLButtonElement>(picker, ".ok").click();
    expect(picker.value).toBe("2025-10-15");
    expect(dismissed).toEqual(["ok"]);
  });

  it("shows nothing selected for a value that is not a date", async () => {
    const picker = await open((element) => Object.assign(element, { value: "2021-02-31" }));
    expect(queryAll(picker, "[aria-pressed=true]")).toHaveLength(0);
  });
});

describe("s-date-spinner and s-time-picker", () => {
  function readSelected(picker: PosElement, wheel: string): string | null {
    const slot = queryAll(picker, `.${wheel} .slot[data-selected]`)[0];
    return slot?.textContent ?? null;
  }

  function clickWheel(picker: PosElement, wheel: string, offset: number): void {
    queryAll(picker, `.${wheel} .slot`)[4 + offset].click();
  }

  it("shows the date as three wheels with the value in the highlighted row", async () => {
    const spinner = await mount<PosElement & PickerBase>("s-date-spinner", (element) => Object.assign(element, { value: "2021-09-17" }));
    spinner.show();
    await spinner.updateComplete;
    expect([readSelected(spinner, "wheel-month"), readSelected(spinner, "wheel-day"), readSelected(spinner, "wheel-year")]).toEqual(["September", "17", "2021"]);
  });

  it("fires input when a wheel settles, and change only when OK confirms a different date", async () => {
    const spinner = await mount<PosElement & PickerBase & { value: string }>("s-date-spinner", (element) => Object.assign(element, { value: "2021-09-17" }));
    spinner.show();
    await spinner.updateComplete;
    const events = recordEvents(spinner, ["input", "change"]);
    clickWheel(spinner, "wheel-month", 1);
    expect(spinner.value).toBe("2021-10-17");
    expect(events).toEqual(["input"]);
    query<HTMLButtonElement>(spinner, ".ok").click();
    expect(events).toEqual(["input", "change"]);
  });

  it("keeps the day inside a shorter month", async () => {
    const spinner = await mount<PosElement & PickerBase & { value: string }>("s-date-spinner", (element) => Object.assign(element, { value: "2021-01-31" }));
    spinner.show();
    await spinner.updateComplete;
    clickWheel(spinner, "wheel-month", 1);
    expect(spinner.value).toBe("2021-02-28");
  });

  it("reverts on CANCEL without a change event", async () => {
    const spinner = await mount<PosElement & PickerBase & { value: string }>("s-date-spinner", (element) => Object.assign(element, { value: "2021-09-17" }));
    spinner.show();
    await spinner.updateComplete;
    const events = recordEvents(spinner, ["change"]);
    clickWheel(spinner, "wheel-year", 2);
    query<HTMLButtonElement>(spinner, ".cancel").click();
    expect(spinner.value).toBe("2021-09-17");
    expect(events).toEqual([]);
  });

  it("moves a wheel with the arrow keys and the mouse wheel", async () => {
    const spinner = await mount<PosElement & PickerBase & { value: string }>("s-date-spinner", (element) => Object.assign(element, { value: "2021-09-17" }));
    spinner.show();
    await spinner.updateComplete;
    query(spinner, ".wheel-day").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    expect(spinner.value).toBe("2021-09-18");
    query(spinner, ".wheel-day").dispatchEvent(new WheelEvent("wheel", { deltaY: -80, cancelable: true }));
    expect(spinner.value).toBe("2021-09-16");
  });

  it("shows the time as a 12-hour clock and writes the value in 24 hours", async () => {
    const picker = await mount<PosElement & PickerBase & { value: string }>("s-time-picker", (element) => Object.assign(element, { value: "9:41" }));
    picker.show();
    await picker.updateComplete;
    expect([readSelected(picker, "wheel-hour"), readSelected(picker, "wheel-minute"), readSelected(picker, "wheel-meridiem")]).toEqual(["9", "41", "AM"]);
    const events = recordEvents(picker, ["input", "change"]);
    clickWheel(picker, "wheel-meridiem", 1);
    expect(picker.value).toBe("21:41:00");
    expect(events).toEqual(["input", "change"]);
  });

  it("starts at midnight for an empty value without setting one", async () => {
    const picker = await mount<PosElement & PickerBase & { value: string }>("s-time-picker");
    picker.show();
    await picker.updateComplete;
    expect([readSelected(picker, "wheel-hour"), readSelected(picker, "wheel-minute"), readSelected(picker, "wheel-meridiem")]).toEqual(["12", "00", "AM"]);
    expect(picker.value).toBe("");
  });
});

describe("s-date-field and s-time-field", () => {
  it("shows the date as text, as Shopify's image does", async () => {
    const field = await mount("s-date-field", (element) => Object.assign(element, { label: "Date", value: "2025-10-08" }));
    expect(query(field, ".control").textContent).toBe("October 8, 2025");
    expect(query(field, ".label-text").textContent).toBe("Date");
    expect(query(field, ".hint").textContent).toBe("");
  });

  it("shows the time on a 12-hour clock", async () => {
    const field = await mount("s-time-field", (element) => Object.assign(element, { label: "Time", value: "11:42" }));
    expect(query(field, ".control").textContent).toBe("11:42 AM");
  });

  it("shows nothing for a value that is not a date", async () => {
    const field = await mount("s-date-field", (element) => Object.assign(element, { value: "tomorrow" }));
    expect(query(field, ".control").textContent).toBe("");
  });

  it("opens the calendar when pressed, and fires input then change on the field once for a chosen day", async () => {
    const field = await mount<PosElement & { value: string }>("s-date-field", (element) => Object.assign(element, { value: "2025-10-08" }));
    const events = recordEvents(field, ["input", "change"]);
    query<HTMLButtonElement>(field, ".control").click();
    const picker = query<PosElement & PickerBase>(field, "s-date-picker");
    expect(picker.hasAttribute("data-open")).toBe(true);
    expect(picker.hasAttribute("data-embedded")).toBe(true);
    expect(query(field, ".popover").hidden).toBe(false);
    await picker.updateComplete;
    queryAll<HTMLButtonElement>(picker, ".grid button.day")[14].click();
    expect(field.value).toBe("2025-10-15");
    expect(events).toEqual(["input", "change"]);
    await field.updateComplete;
    expect(query(field, ".control").textContent).toBe("October 15, 2025");
  });

  it("closes the popover when OK is pressed or the page is pressed outside", async () => {
    const field = await mount("s-date-field", (element) => Object.assign(element, { value: "2025-10-08" }));
    query<HTMLButtonElement>(field, ".control").click();
    const picker = query<PosElement & PickerBase>(field, "s-date-picker");
    await picker.updateComplete;
    query<HTMLButtonElement>(picker, ".ok").click();
    expect(query(field, ".popover").hidden).toBe(true);
    query<HTMLButtonElement>(field, ".control").click();
    expect(query(field, ".popover").hidden).toBe(false);
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    expect(query(field, ".popover").hidden).toBe(true);
  });

  it("does not open when disabled", async () => {
    const field = await mount("s-date-field", (element) => Object.assign(element, { disabled: true }));
    query<HTMLButtonElement>(field, ".control").click();
    expect(field.shadowRoot?.querySelector("s-date-picker")).toBeNull();
  });

  it("opens the wheels from the time field and writes the picked time to the field", async () => {
    const field = await mount<PosElement & { value: string }>("s-time-field", (element) => Object.assign(element, { value: "11:42" }));
    query<HTMLButtonElement>(field, ".control").click();
    const picker = query<PosElement & PickerBase>(field, "s-time-picker");
    await picker.updateComplete;
    queryAll(picker, ".wheel-hour .slot")[5].click();
    expect(field.value).toBe("00:42:00");
    await field.updateComplete;
    expect(query(field, ".control").textContent).toBe("12:42 AM");
  });
});
