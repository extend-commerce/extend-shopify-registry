// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { defineExtensionElements } from "./define-extension-elements";
import { FORM_ELEMENT_FAMILY } from "./form-element-classes";

beforeAll(() => defineExtensionElements());

afterEach(() => {
  document.body.replaceChildren();
});

/** Waits for every queued render, including the ones a render queues in a neighbour. */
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

function control<T extends HTMLElement = HTMLInputElement>(host: HTMLElement): T {
  return find<T>(".control", shadow(host));
}

async function setProps(host: HTMLElement, props: Record<string, unknown>): Promise<void> {
  Object.assign(host, props);
  await settle();
}

function type(host: HTMLElement, text: string): void {
  const input = control<HTMLInputElement>(host);
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
}

function commit(host: HTMLElement): void {
  control(host).dispatchEvent(new Event("change", { bubbles: true }));
}

function recordEvents(host: HTMLElement, names: readonly string[]): string[] {
  const seen: string[] = [];
  for (const name of names) host.addEventListener(name, () => seen.push(name));
  return seen;
}

function read(host: HTMLElement, name: string): unknown {
  return Reflect.get(host, name);
}

describe("the form family", () => {
  it("draws the 20 form tags", () => {
    expect(FORM_ELEMENT_FAMILY.map((elementClass) => elementClass.spec.tag).sort()).toEqual(
      [
        "s-form", "s-text-field", "s-email-field", "s-password-field", "s-url-field", "s-number-field", "s-money-field", "s-phone-field", "s-text-area",
        "s-date-field", "s-date-picker", "s-select", "s-option", "s-checkbox", "s-switch", "s-choice-list", "s-choice", "s-consent-checkbox", "s-consent-phone-field", "s-drop-zone",
      ].sort(),
    );
  });
});

describe("text-like fields", () => {
  it.each([
    ["s-text-field", "input", "text", null],
    ["s-email-field", "input", "text", "email"],
    ["s-password-field", "input", "password", null],
    ["s-url-field", "input", "text", "url"],
    ["s-phone-field", "input", "tel", null],
    ["s-consent-phone-field", "input", "tel", null],
    ["s-text-area", "textarea", "textarea", null],
  ])("%s draws a native %s of type %s with input mode %s", async (tag, nativeTag, nativeType, inputMode) => {
    await render(`<${tag} label="Label"></${tag}>`);
    const native = control(find(tag));
    expect(native.localName).toBe(nativeTag);
    expect(Reflect.get(native, "type")).toBe(nativeType);
    expect(native.getAttribute("inputmode")).toBe(inputMode);
  });

  it("ties the label to the control and floats it once there is a value", async () => {
    await render(`<s-text-field label="First name"></s-text-field>`);
    const field = find("s-text-field");
    const label = find<HTMLLabelElement>(".label", shadow(field));
    expect(label.textContent).toBe("First name");
    expect(label.getAttribute("for")).toBe(control(field).id);
    expect(field.hasAttribute("data-has-label")).toBe(true);
    expect(field.hasAttribute("data-floated")).toBe(false);
    await setProps(field, { value: "Taylor" });
    expect(field.hasAttribute("data-floated")).toBe(true);
  });

  it("keeps a hidden label for assistive technology only", async () => {
    await render(`<s-text-field label="Search" labelaccessibilityvisibility="exclusive"></s-text-field>`);
    const field = find("s-text-field");
    expect(field.hasAttribute("data-label-hidden")).toBe(true);
    expect(field.hasAttribute("data-has-label")).toBe(false);
    expect(find(".label", shadow(field)).textContent).toBe("Search");
  });

  it("fires input while typing and change when committed, with the value on the host", async () => {
    await render(`<s-text-field label="Name"></s-text-field>`);
    const field = find("s-text-field");
    const values: string[] = [];
    field.addEventListener("input", (event) => values.push(`input:${String(Reflect.get(event.currentTarget ?? {}, "value"))}`));
    field.addEventListener("change", (event) => values.push(`change:${String(Reflect.get(event.currentTarget ?? {}, "value"))}`));
    type(field, "Tay");
    type(field, "Taylor");
    commit(field);
    expect(values).toEqual(["input:Tay", "input:Taylor", "change:Taylor"]);
    expect(read(field, "value")).toBe("Taylor");
  });

  it("does not move the caret when the template sets the value it already has", async () => {
    await render(`<s-text-field label="Name"></s-text-field>`);
    const field = find("s-text-field");
    const input = control<HTMLInputElement>(field);
    input.focus();
    type(field, "abcd");
    input.setSelectionRange(2, 2);
    await setProps(field, { value: "abcd" });
    expect(input.selectionStart).toBe(2);
    expect(input.value).toBe("abcd");
  });

  it("keeps the caret in place when the template changes the value under a focused field", async () => {
    await render(`<s-text-field label="Name"></s-text-field>`);
    const field = find("s-text-field");
    const input = control<HTMLInputElement>(field);
    input.focus();
    type(field, "abcd");
    input.setSelectionRange(2, 2);
    await setProps(field, { value: "ABCD" });
    expect(input.value).toBe("ABCD");
    expect(input.selectionStart).toBe(2);
  });

  it("uses defaultValue until a value is set, and an empty value then clears the field", async () => {
    await render(`<s-text-field label="Name" defaultvalue="Taylor"></s-text-field>`);
    const field = find("s-text-field");
    expect(control<HTMLInputElement>(field).value).toBe("Taylor");
    expect(read(field, "value")).toBe("Taylor");
    await setProps(field, { value: "" });
    expect(control<HTMLInputElement>(field).value).toBe("");
  });

  it("passes required, read only, disabled, name, length limits, autocomplete and placeholder to the control", async () => {
    await render(`<s-text-field label="Name"></s-text-field>`);
    const field = find("s-text-field");
    await setProps(field, { required: true, readOnly: true, disabled: true, name: "first", maxLength: 10, minLength: 2, autocomplete: "shipping given-name", placeholder: "Taylor" });
    const input = control<HTMLInputElement>(field);
    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.readOnly).toBe(true);
    expect(input.disabled).toBe(true);
    expect(input.name).toBe("first");
    expect(input.maxLength).toBe(10);
    expect(input.minLength).toBe(2);
    expect(input.getAttribute("autocomplete")).toBe("shipping given-name");
    expect(input.placeholder).toBe("Taylor");
    expect(field.hasAttribute("data-disabled")).toBe(true);
  });

  it("announces an error, ties it to the control and removes it again", async () => {
    await render(`<s-text-field label="Email"></s-text-field>`);
    const field = find("s-text-field");
    await setProps(field, { error: "Enter an email address" });
    const message = find(".error", shadow(field));
    expect(message.getAttribute("role")).toBe("alert");
    expect(message.hidden).toBe(false);
    expect(message.textContent).toBe("Enter an email address");
    const input = control<HTMLInputElement>(field);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(find(`#${input.getAttribute("aria-describedby")}`, shadow(field))).toBe(message);
    expect(field.hasAttribute("data-invalid")).toBe(true);
    await setProps(field, { error: "" });
    expect(message.hidden).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(input.hasAttribute("aria-describedby")).toBe(false);
  });

  it("draws an icon, a prefix and a suffix, and has an accessory slot", async () => {
    await render(`<s-text-field label="Price" icon="cash-dollar" suffix="USD"><s-button slot="accessory">Apply</s-button></s-text-field>`);
    const field = find("s-text-field");
    await setProps(field, { prefix: "$" });
    expect(find(".icon svg", shadow(field))).not.toBeNull();
    expect(find(".prefix", shadow(field)).textContent).toBe("$");
    expect(find(".suffix", shadow(field)).textContent).toBe("USD");
    expect(find("slot[name=accessory]", shadow(field))).not.toBeNull();
  });
});

describe("the prefix property", () => {
  it("is an own accessor, because every element already has an XML prefix getter that the base class skips", async () => {
    expect("prefix" in HTMLElement.prototype).toBe(true);
    for (const tag of ["s-text-field", "s-number-field"]) {
      await render(`<${tag} label="Amount"></${tag}>`);
      const field = find(tag);
      expect(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "prefix")?.set).toBeTypeOf("function");
      expect(read(field, "prefix")).toBe("");
      Reflect.set(field, "prefix", "https://");
      await settle();
      expect(read(field, "prefix")).toBe("https://");
      expect(find(".prefix", shadow(field)).textContent).toBe("https://");
      Reflect.set(field, "prefix", "");
      await settle();
      expect(find(".prefix", shadow(field)).textContent).toBe("");
    }
  });
});

describe("number and money fields", () => {
  it("steps with the buttons, lands on a limit and disables a button at its limit", async () => {
    await render(`<s-number-field label="Quantity" value="8" min="1" max="10" step="2"></s-number-field>`);
    const field = find("s-number-field");
    const seen = recordEvents(field, ["input", "change"]);
    const increase = find<HTMLButtonElement>(".increase", shadow(field));
    increase.click();
    await settle();
    expect(read(field, "value")).toBe("10");
    expect(seen).toEqual(["input", "change"]);
    expect(increase.disabled).toBe(true);
    find<HTMLButtonElement>(".decrease", shadow(field)).click();
    await settle();
    expect(read(field, "value")).toBe("8");
  });

  it("steps with the arrow keys, and hides the buttons and ignores the keys when controls is none", async () => {
    await render(`<s-number-field label="Quantity" value="1"></s-number-field>`);
    const field = find("s-number-field");
    control(field).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, composed: true }));
    await settle();
    expect(read(field, "value")).toBe("2");
    await setProps(field, { controls: "none" });
    expect(find(".stepper", shadow(field)).hidden).toBe(true);
    control(field).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, composed: true }));
    await settle();
    expect(read(field, "value")).toBe("2");
  });

  it("does not step a read-only or disabled field", async () => {
    await render(`<s-number-field label="Quantity" value="1" readonly></s-number-field>`);
    const field = find("s-number-field");
    control(field).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, composed: true }));
    await settle();
    expect(read(field, "value")).toBe("1");
  });

  it("has its own inputMode accessor and prefers a decimal keyboard", async () => {
    await render(`<s-number-field label="Quantity"></s-number-field>`);
    const field = find("s-number-field");
    expect(control(field).getAttribute("inputmode")).toBe("decimal");
    Reflect.set(field, "inputMode", "numeric");
    await settle();
    expect(read(field, "inputMode")).toBe("numeric");
    expect(control(field).getAttribute("inputmode")).toBe("numeric");
  });

  it("steps a money field with the arrow keys and keeps two decimals of precision", async () => {
    await render(`<s-money-field label="Price" value="9.99" step="0.5"></s-money-field>`);
    const field = find("s-money-field");
    control(field).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, composed: true }));
    await settle();
    expect(read(field, "value")).toBe("10.49");
    expect(control(field).getAttribute("inputmode")).toBe("decimal");
  });
});

describe("s-form", () => {
  it("submits when a submit button inside it is pressed", async () => {
    await render(`<s-form><s-text-field label="Email"></s-text-field><s-button type="submit">Submit</s-button></s-form>`);
    const seen = recordEvents(find("s-form"), ["submit"]);
    find<HTMLButtonElement>("button", shadow(find("s-button"))).click();
    expect(seen).toEqual(["submit"]);
  });

  it("submits when Enter is pressed in a single-line field, and not in a text area", async () => {
    await render(`<s-form><s-text-field label="Email"></s-text-field><s-text-area label="Note"></s-text-area></s-form>`);
    const seen = recordEvents(find("s-form"), ["submit"]);
    control(find("s-text-field")).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true, cancelable: true }));
    expect(seen).toEqual(["submit"]);
    control(find("s-text-area")).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true, cancelable: true }));
    expect(seen).toEqual(["submit"]);
  });

  it("stops both kinds of submit while disabled, before an extension's own handler runs", async () => {
    await render(`<s-form disabled><s-text-field label="Email"></s-text-field><s-button type="submit">Submit</s-button></s-form>`);
    const form = find("s-form");
    const handler = vi.fn();
    form.addEventListener("submit", handler);
    control(find("s-text-field")).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true, cancelable: true }));
    find<HTMLButtonElement>("button", shadow(find("s-button"))).click();
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("s-select", () => {
  const SELECT = `<s-select label="Country"><s-option value="ca">Canada</s-option><s-option value="us" selected>United States</s-option><s-option value="mx" disabled>Mexico</s-option></s-select>`;

  it("draws a native select from its options, with the chosen one selected", async () => {
    await render(SELECT);
    const select = find("s-select");
    const native = control<HTMLSelectElement>(select);
    expect([...native.options].map((option) => [option.value, option.textContent, option.disabled])).toEqual([
      ["ca", "Canada", false],
      ["us", "United States", false],
      ["mx", "Mexico", true],
    ]);
    expect(native.value).toBe("us");
    expect(read(select, "value")).toBe("us");
    expect(select.hasAttribute("data-floated")).toBe(true);
  });

  it("starts on the first option when nothing is chosen, and on the placeholder when there is one", async () => {
    await render(`<s-select label="Country"><s-option value="ca">Canada</s-option></s-select>`);
    expect(read(find("s-select"), "value")).toBe("ca");
    await render(`<s-select label="Country" placeholder="Choose"><s-option value="ca">Canada</s-option></s-select>`);
    const select = find("s-select");
    expect(read(select, "value")).toBe("");
    expect(control<HTMLSelectElement>(select).selectedOptions[0]?.textContent).toBe("Choose");
  });

  it("takes the value the template sets, and uses the text of an option that has no value", async () => {
    await render(`<s-select label="Size"><s-option>Small</s-option><s-option>Large</s-option></s-select>`);
    const select = find("s-select");
    await setProps(select, { value: "Large" });
    expect(control<HTMLSelectElement>(select).value).toBe("Large");
  });

  it("fires change with the new value and marks the chosen option", async () => {
    await render(SELECT);
    const select = find("s-select");
    const values: string[] = [];
    select.addEventListener("change", (event) => values.push(String(Reflect.get(event.currentTarget ?? {}, "value"))));
    const native = control<HTMLSelectElement>(select);
    native.value = "ca";
    native.dispatchEvent(new Event("change", { bubbles: true }));
    expect(values).toEqual(["ca"]);
    expect(read(find("s-option[value=ca]"), "selected")).toBe(true);
    expect(read(find("s-option[value=us]"), "selected")).toBe(false);
  });

  it("follows an option added later", async () => {
    await render(SELECT);
    const select = find("s-select");
    const added = document.createElement("s-option");
    added.setAttribute("value", "gb");
    added.textContent = "United Kingdom";
    select.append(added);
    await settle();
    expect(control<HTMLSelectElement>(select).options).toHaveLength(4);
  });
});

describe("checkboxes and switches", () => {
  it("toggles, fires change with checked on the host, and keeps checked as the buyer left it", async () => {
    await render(`<s-checkbox label="Email me" name="news"></s-checkbox>`);
    const checkbox = find("s-checkbox");
    const seen: boolean[] = [];
    checkbox.addEventListener("change", (event) => seen.push(Reflect.get(event.currentTarget ?? {}, "checked") === true));
    control<HTMLInputElement>(checkbox).click();
    expect(seen).toEqual([true]);
    expect(read(checkbox, "checked")).toBe(true);
    control<HTMLInputElement>(checkbox).click();
    expect(seen).toEqual([true, false]);
  });

  it("uses defaultChecked until checked is set, and a set false wins over it", async () => {
    await render(`<s-checkbox label="Email me" defaultchecked></s-checkbox>`);
    const checkbox = find("s-checkbox");
    expect(control<HTMLInputElement>(checkbox).checked).toBe(true);
    await setProps(checkbox, { checked: false });
    expect(control<HTMLInputElement>(checkbox).checked).toBe(false);
  });

  it("shows the label slot instead of the label prop, with the error announced and tied to the box", async () => {
    await render(`<s-checkbox label="Plain" required><s-text slot="label">Rich label</s-text></s-checkbox>`);
    const checkbox = find("s-checkbox");
    expect(find("slot[name=label]", shadow(checkbox))).not.toBeNull();
    expect(control<HTMLInputElement>(checkbox).required).toBe(true);
    await setProps(checkbox, { error: "Accept the terms", accessibilityLabel: "Terms" });
    const input = control<HTMLInputElement>(checkbox);
    expect(input.getAttribute("aria-describedby")).toBe(find(".error", shadow(checkbox)).id);
    expect(input.getAttribute("aria-label")).toBe("Terms");
    expect(find(".error", shadow(checkbox)).getAttribute("role")).toBe("alert");
  });

  it("runs its command on the element commandFor names when it changes", async () => {
    await render(`<s-checkbox label="Gift" commandfor="gift-note" command="--toggle"></s-checkbox><s-box id="gift-note"></s-box>`);
    const commands: string[] = [];
    find("#gift-note").addEventListener("command", (event) => commands.push(String(Reflect.get(event, "command"))));
    control<HTMLInputElement>(find("s-checkbox")).click();
    expect(commands).toEqual(["--toggle"]);
  });

  it("is a switch with the switch role, and fires change with checked", async () => {
    await render(`<s-switch label="Shipping insurance"></s-switch>`);
    const toggle = find("s-switch");
    const input = control<HTMLInputElement>(toggle);
    expect(input.getAttribute("role")).toBe("switch");
    const seen: boolean[] = [];
    toggle.addEventListener("change", (event) => seen.push(Reflect.get(event.currentTarget ?? {}, "checked") === true));
    input.click();
    expect(seen).toEqual([true]);
    await settle();
    expect(toggle.hasAttribute("data-checked")).toBe(true);
  });

  it("records its consent policy and otherwise behaves as a checkbox", async () => {
    await render(`<s-consent-checkbox label="Text me" policy="sms-marketing"></s-consent-checkbox>`);
    const consent = find("s-consent-checkbox");
    expect(consent.dataset.policy).toBe("sms-marketing");
    expect(find("slot[name=required]", shadow(consent))).not.toBeNull();
    control<HTMLInputElement>(consent).click();
    expect(read(consent, "checked")).toBe(true);
  });

  it("records the policy of a consent phone field", async () => {
    await render(`<s-consent-phone-field label="Phone" policy="sms-marketing"></s-consent-phone-field>`);
    expect(find("s-consent-phone-field").dataset.policy).toBe("sms-marketing");
  });
});

describe("s-choice-list", () => {
  const RADIOS = `<s-choice-list label="Pickup"><s-choice value="a">Yonge</s-choice><s-choice value="b" selected>Distillery</s-choice><s-choice value="c">Yorkville</s-choice></s-choice-list>`;

  it("reads the selected choice as its values and draws radios", async () => {
    await render(RADIOS);
    const list = find("s-choice-list");
    expect(read(list, "values")).toEqual(["b"]);
    expect(control<HTMLInputElement>(find("s-choice[value=b]")).type).toBe("radio");
    expect(control<HTMLInputElement>(find("s-choice[value=b]")).checked).toBe(true);
    expect(list.getAttribute("role")).toBe("radiogroup");
  });

  it("fires input then change with the new values on the list when a choice is pressed", async () => {
    await render(RADIOS);
    const list = find("s-choice-list");
    const seen: string[] = [];
    list.addEventListener("input", (event) => seen.push(`input:${String(Reflect.get(event.currentTarget ?? {}, "values"))}`));
    list.addEventListener("change", (event) => seen.push(`change:${String(Reflect.get(event.currentTarget ?? {}, "values"))}`));
    control<HTMLInputElement>(find("s-choice[value=c]")).click();
    await settle();
    expect(seen).toEqual(["input:c", "change:c"]);
    expect(control<HTMLInputElement>(find("s-choice[value=b]")).checked).toBe(false);
    expect(read(find("s-choice[value=c]"), "selected")).toBe(true);
  });

  it("moves the choice with the arrow keys, wrapping at the ends and skipping a disabled choice", async () => {
    await render(`<s-choice-list label="Pickup"><s-choice value="a" selected>A</s-choice><s-choice value="b" disabled>B</s-choice><s-choice value="c">C</s-choice></s-choice-list>`);
    const list = find("s-choice-list");
    const seen = recordEvents(list, ["change"]);
    control(find("s-choice[value=a]")).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, composed: true, cancelable: true }));
    await settle();
    expect(read(list, "values")).toEqual(["c"]);
    control(find("s-choice[value=c]")).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, composed: true, cancelable: true }));
    await settle();
    expect(read(list, "values")).toEqual(["a"]);
    expect(seen).toEqual(["change", "change"]);
  });

  it("keeps one tab stop in a radio group and one for each checkbox", async () => {
    await render(RADIOS);
    expect(["a", "b", "c"].map((value) => control(find(`s-choice[value=${value}]`)).tabIndex)).toEqual([-1, 0, -1]);
    await setProps(find("s-choice-list"), { multiple: true });
    expect(["a", "b", "c"].map((value) => control(find(`s-choice[value=${value}]`)).tabIndex)).toEqual([0, 0, 0]);
  });

  it("toggles several choices when multiple, and follows values the template sets", async () => {
    await render(`<s-choice-list label="Extras" multiple><s-choice value="a">A</s-choice><s-choice value="b">B</s-choice></s-choice-list>`);
    const list = find("s-choice-list");
    expect(control<HTMLInputElement>(find("s-choice[value=a]")).type).toBe("checkbox");
    control<HTMLInputElement>(find("s-choice[value=a]")).click();
    control<HTMLInputElement>(find("s-choice[value=b]")).click();
    await settle();
    expect(read(list, "values")).toEqual(["a", "b"]);
    control<HTMLInputElement>(find("s-choice[value=a]")).click();
    await settle();
    expect(read(list, "values")).toEqual(["b"]);
    await setProps(list, { values: ["a"] });
    expect(control<HTMLInputElement>(find("s-choice[value=a]")).checked).toBe(true);
    expect(control<HTMLInputElement>(find("s-choice[value=b]")).checked).toBe(false);
  });

  it("uses defaultSelected until the buyer or the template chooses", async () => {
    await render(`<s-choice-list label="Pickup"><s-choice value="a">A</s-choice><s-choice value="b" defaultselected>B</s-choice></s-choice-list>`);
    expect(read(find("s-choice-list"), "values")).toEqual(["b"]);
  });

  it("passes its variant to the choices, shows details and selected content, and announces an error", async () => {
    await render(
      `<s-choice-list label="Pickup" variant="block" error="Choose a store"><s-choice value="a" selected>A<span slot="details">1 Dundas St</span><span slot="secondary-content">1.2 km</span><span slot="selected-content">Open until 9</span></s-choice></s-choice-list>`,
    );
    const list = find("s-choice-list");
    const choice = find("s-choice");
    expect(list.dataset.variant).toBe("block");
    expect(choice.dataset.variant).toBe("block");
    for (const name of ["details", "secondary-content", "selected-content"]) expect(find(`slot[name=${name}]`, shadow(choice))).not.toBeNull();
    expect(find(".selected-content", shadow(choice)).hidden).toBe(false);
    expect(find(".error", shadow(list)).textContent).toBe("Choose a store");
    expect(choice.hasAttribute("data-error")).toBe(true);
  });

  it("disables every choice when the list is disabled", async () => {
    await render(RADIOS);
    await setProps(find("s-choice-list"), { disabled: true });
    expect(control<HTMLInputElement>(find("s-choice[value=a]")).disabled).toBe(true);
  });
});

describe("s-drop-zone", () => {
  function drop(zone: HTMLElement, files: File[]): void {
    const event = Object.assign(new Event("drop", { bubbles: true, cancelable: true }), { dataTransfer: { files } });
    find(".zone", shadow(zone)).dispatchEvent(event);
  }

  it("keeps a dropped file, sets the fake path as its value and fires input then change", async () => {
    await render(`<s-drop-zone label="Proof of purchase" accept=".pdf"></s-drop-zone>`);
    const zone = find("s-drop-zone");
    const seen = recordEvents(zone, ["input", "change", "droprejected"]);
    drop(zone, [new File(["x"], "receipt.pdf", { type: "application/pdf" })]);
    await settle();
    expect(seen).toEqual(["input", "change"]);
    expect(read(zone, "value")).toBe("C:\\fakepath\\receipt.pdf");
    expect((read(zone, "files") as File[]).map((file) => file.name)).toEqual(["receipt.pdf"]);
    expect(find(".files li", shadow(zone)).textContent).toBe("receipt.pdf");
  });

  it("reports a file the accept list refuses and does not keep it", async () => {
    await render(`<s-drop-zone label="Photo" accept="image/*"></s-drop-zone>`);
    const zone = find("s-drop-zone");
    const rejected: string[][] = [];
    zone.addEventListener("droprejected", (event) => rejected.push(((event as CustomEvent<File[]>).detail).map((file) => file.name)));
    drop(zone, [new File(["x"], "notes.txt", { type: "text/plain" })]);
    await settle();
    expect(rejected).toEqual([["notes.txt"]]);
    expect(read(zone, "files")).toEqual([]);
    expect(read(zone, "value")).toBe("");
  });

  it("keeps only the first file unless multiple, and clears when the template sets an empty value", async () => {
    await render(`<s-drop-zone label="Files"></s-drop-zone>`);
    const zone = find("s-drop-zone");
    drop(zone, [new File(["x"], "a.png", { type: "image/png" }), new File(["y"], "b.png", { type: "image/png" })]);
    await settle();
    expect((read(zone, "files") as File[]).map((file) => file.name)).toEqual(["a.png"]);
    await setProps(zone, { value: "" });
    expect(read(zone, "files")).toEqual([]);
    await setProps(zone, { multiple: true });
    drop(zone, [new File(["x"], "a.png", { type: "image/png" }), new File(["y"], "b.png", { type: "image/png" })]);
    await settle();
    expect((read(zone, "files") as File[]).map((file) => file.name)).toEqual(["a.png", "b.png"]);
  });

  it("announces an error and disables its button when disabled", async () => {
    await render(`<s-drop-zone label="Files" error="Add a file" disabled></s-drop-zone>`);
    const zone = find("s-drop-zone");
    expect(find(".error", shadow(zone)).getAttribute("role")).toBe("alert");
    expect(find<HTMLButtonElement>(".add", shadow(zone)).disabled).toBe(true);
    expect(find(".add", shadow(zone)).getAttribute("aria-describedby")).toBe(find(".error", shadow(zone)).id);
  });
});
