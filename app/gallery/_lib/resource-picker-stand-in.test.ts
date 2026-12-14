// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { installAppBridgeStandIn } from "./app-bridge-stand-in";
import { RESOURCE_PICKER_PRODUCTS } from "./resource-picker-stand-in";

beforeAll(() => installAppBridgeStandIn());

afterEach(() => {
  document.body.innerHTML = "";
});

function pickerDialog(): HTMLElement {
  const dialog = document.querySelector<HTMLElement>('[aria-label="Resource picker"]');
  if (!dialog) throw new Error("The resource picker dialog is not open");
  return dialog;
}

describe("the resource picker stand-in", () => {
  it("opens a labelled dialog with the catalog, and cancel returns undefined", async () => {
    const pending = shopify.resourcePicker({ type: "product", action: "add", multiple: true, selectionIds: [] });

    expect(pickerDialog().getAttribute("aria-label")).toBe("Resource picker");
    expect(pickerDialog().textContent).toContain("Preview stand-in");
    expect(pickerDialog().querySelectorAll("input[data-product]")).toHaveLength(RESOURCE_PICKER_PRODUCTS.length);

    pickerDialog().querySelector("button")?.click();

    await expect(pending).resolves.toBeUndefined();
    expect(document.querySelector('[aria-label="Resource picker"]')).toBeNull();
  });

  it("returns the checked products and preselects selectionIds", async () => {
    const [sweater, scarf] = RESOURCE_PICKER_PRODUCTS;
    const pending = shopify.resourcePicker({
      type: "product",
      action: "add",
      multiple: true,
      selectionIds: [{ id: sweater.id }],
    });
    const inputs = [...pickerDialog().querySelectorAll<HTMLInputElement>("input[data-product]")];

    expect(inputs.find((input) => input.value === sweater.id)?.checked).toBe(true);
    const scarfInput = inputs.find((input) => input.value === scarf.id);
    if (!scarfInput) throw new Error("Wool scarf is not in the picker");
    scarfInput.checked = true;
    pickerDialog().querySelectorAll("button")[1]?.click();

    await expect(pending).resolves.toEqual([sweater, scarf]);
  });

  it("stops a check that would pass a numeric cap", async () => {
    const pending = shopify.resourcePicker({ type: "product", multiple: 1, selectionIds: [] });
    const [first, second] = [...pickerDialog().querySelectorAll<HTMLInputElement>("input[data-product]")];

    first.checked = true;
    first.dispatchEvent(new Event("change"));
    second.checked = true;
    second.dispatchEvent(new Event("change"));

    expect(second.checked).toBe(false);
    pickerDialog().querySelector("button")?.click();
    await pending;
  });

  it("hides products the filter query does not match", async () => {
    const pending = shopify.resourcePicker({ type: "product", multiple: true, filter: { query: "scarf" } });

    expect([...pickerDialog().querySelectorAll("input[data-product]")]).toHaveLength(1);
    expect(pickerDialog().textContent).toContain("Wool scarf");

    pickerDialog().querySelector("button")?.click();
    await pending;
  });

  it("returns only the products that are still ticked after the merchant unticks one", async () => {
    const [sweater, scarf] = RESOURCE_PICKER_PRODUCTS;
    const pending = shopify.resourcePicker({
      type: "product",
      multiple: true,
      selectionIds: [{ id: sweater.id }, { id: scarf.id }],
    });

    const scarfInput = [...pickerDialog().querySelectorAll<HTMLInputElement>("input[data-product]")].find(
      (input) => input.value === scarf.id,
    );
    if (!scarfInput) throw new Error("Wool scarf is not in the picker");
    scarfInput.checked = false;
    scarfInput.dispatchEvent(new Event("change", { bubbles: true }));
    clickButton("Add selected products");

    await expect(pending).resolves.toEqual([sweater]);
  });

  it("returns an empty list when every product is unticked", async () => {
    const [sweater] = RESOURCE_PICKER_PRODUCTS;
    const pending = shopify.resourcePicker({ type: "product", multiple: true, selectionIds: [{ id: sweater.id }] });

    untick(`input[data-product][value="${sweater.id}"]`);
    clickButton("Add selected products");

    await expect(pending).resolves.toEqual([]);
  });

  it("preselects only the variants named in selectionIds and returns only the ticked ones", async () => {
    const [sweater] = RESOURCE_PICKER_PRODUCTS;
    const [small, large] = sweater.variants;
    const pending = shopify.resourcePicker({
      type: "product",
      multiple: true,
      selectionIds: [{ id: sweater.id, variants: [{ id: small.id }] }],
    });

    expect(variantInput(small.id).checked).toBe(true);
    expect(variantInput(large.id).checked).toBe(false);

    tick(`input[data-variant][value="${large.id}"]`);
    untick(`input[data-variant][value="${small.id}"]`);
    clickButton("Add selected products");

    await expect(pending).resolves.toEqual([{ ...sweater, variants: [large] }]);
  });

  it("ticks every variant when a product is ticked, and drops the product when its last variant is unticked", async () => {
    const [sweater] = RESOURCE_PICKER_PRODUCTS;
    const pending = shopify.resourcePicker({ type: "product", multiple: true, selectionIds: [] });

    tick(`input[data-product][value="${sweater.id}"]`);
    for (const variant of sweater.variants) expect(variantInput(variant.id).checked).toBe(true);

    for (const variant of sweater.variants) untick(`input[data-variant][value="${variant.id}"]`);
    expect(document.querySelector<HTMLInputElement>(`input[data-product][value="${sweater.id}"]`)?.checked).toBe(false);
    clickButton("Add selected products");

    await expect(pending).resolves.toEqual([]);
  });
});

function variantInput(variantId: string): HTMLInputElement {
  const input = pickerDialog().querySelector<HTMLInputElement>(`input[data-variant][value="${variantId}"]`);
  if (!input) throw new Error(`Variant ${variantId} is not in the picker`);
  return input;
}

function setChecked(selector: string, isChecked: boolean): void {
  const input = pickerDialog().querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`${selector} is not in the picker`);
  input.checked = isChecked;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function tick(selector: string): void {
  setChecked(selector, true);
}

function untick(selector: string): void {
  setChecked(selector, false);
}

function clickButton(name: string): void {
  const button = [...pickerDialog().querySelectorAll("button")].find((candidate) => candidate.textContent === name);
  if (!button) throw new Error(`The button ${name} is not in the picker`);
  button.click();
}
