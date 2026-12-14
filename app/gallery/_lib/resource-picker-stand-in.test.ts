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
    expect(pickerDialog().querySelectorAll("input")).toHaveLength(RESOURCE_PICKER_PRODUCTS.length);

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
    const inputs = [...pickerDialog().querySelectorAll("input")];

    expect(inputs.find((input) => input.value === sweater.id)?.checked).toBe(true);
    const scarfInput = inputs.find((input) => input.value === scarf.id);
    if (!scarfInput) throw new Error("Wool scarf is not in the picker");
    scarfInput.checked = true;
    pickerDialog().querySelectorAll("button")[1]?.click();

    await expect(pending).resolves.toEqual([sweater, scarf]);
  });

  it("stops a check that would pass a numeric cap", async () => {
    const pending = shopify.resourcePicker({ type: "product", multiple: 1, selectionIds: [] });
    const [first, second] = [...pickerDialog().querySelectorAll("input")];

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

    expect([...pickerDialog().querySelectorAll("input")]).toHaveLength(1);
    expect(pickerDialog().textContent).toContain("Wool scarf");

    pickerDialog().querySelector("button")?.click();
    await pending;
  });
});
