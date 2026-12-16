// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { installAppBridgeStandIn, isReadByPolaris } from "./app-bridge-stand-in";

function mountSaveBar(): { onSave: () => void; onDiscard: () => void } {
  const onSave = vi.fn();
  const onDiscard = vi.fn();
  document.body.innerHTML =
    '<ui-save-bar id="bar"><button variant="primary" id="save">Save</button><button id="discard">Discard</button></ui-save-bar>';
  document.getElementById("save")?.addEventListener("click", onSave);
  document.getElementById("discard")?.addEventListener("click", onDiscard);
  return { onSave, onDiscard };
}

function readBar(): HTMLElement | null | undefined {
  return document.getElementById("bar")?.shadowRoot?.querySelector<HTMLElement>(".bar");
}

beforeAll(() => installAppBridgeStandIn());

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("the App Bridge stand-in", () => {
  it("keeps the bar hidden until shopify.saveBar.show is called, and hides it again", async () => {
    mountSaveBar();
    expect(readBar()?.hidden).toBe(true);

    await shopify.saveBar.show("bar");
    expect(readBar()?.hidden).toBe(false);

    await shopify.saveBar.hide("bar");
    expect(readBar()?.hidden).toBe(true);
  });

  it("sends the Save click to the primary button and the Discard click to the plain one", () => {
    const { onSave, onDiscard } = mountSaveBar();
    const shadowRoot = document.getElementById("bar")?.shadowRoot;

    shadowRoot?.querySelector<HTMLButtonElement>("button.save")?.click();
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onDiscard).not.toHaveBeenCalled();

    shadowRoot?.querySelector<HTMLButtonElement>("button.discard")?.click();
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it("shows Save as busy while the primary button has the loading attribute", async () => {
    mountSaveBar();
    await shopify.saveBar.show("bar");

    document.getElementById("save")?.setAttribute("loading", "");
    await Promise.resolve();

    const saveButton = document.getElementById("bar")?.shadowRoot?.querySelector<HTMLButtonElement>("button.save");
    expect(saveButton?.disabled).toBe(true);
    expect(saveButton?.textContent).toBe("Saving");
  });

  it("rejects for a save bar that is not on the page, as the real API does", async () => {
    await expect(shopify.saveBar.show("missing")).rejects.toThrow('No save bar has the id "missing"');
  });

  it("shows a toast with the message, and removes it after its duration", () => {
    vi.useFakeTimers();

    shopify.toast.show("Settings saved", { duration: 1000 });
    expect(document.querySelector('[role="status"]')?.textContent).toBe("Settings saved");

    vi.advanceTimersByTime(1000);
    expect(document.querySelector('[role="status"]')).toBeNull();
  });
});

describe("isReadByPolaris", () => {
  it("is true when the read comes from Shopify's polaris script", () => {
    const stack = "Error\n    at get (app-bridge-stand-in.ts:1:1)\n    at Yu (https://cdn.shopify.com/shopifycloud/polaris-2.js:1:104233)";

    expect(isReadByPolaris(stack)).toBe(true);
  });

  it("is false when the app reads it inside a click that Polaris passed on to the app", () => {
    const stack = [
      "Error",
      "    at get (app-bridge-stand-in.ts:1:1)",
      "    at onClick (http://localhost/_next/static/chunks/home-page-sections.js:1:1)",
      "    at HTMLElement.dispatchEvent (<anonymous>)",
      "    at Yu (https://cdn.shopify.com/shopifycloud/polaris-2.js:1:104233)",
    ].join("\n");

    expect(isReadByPolaris(stack)).toBe(false);
  });

  it("reads the caller in a stack that has no header line", () => {
    const polarisStack = "get@app-bridge-stand-in.ts:1:1\nYu@https://cdn.shopify.com/shopifycloud/polaris-2.js:1:104233";
    const appStack = "get@app-bridge-stand-in.ts:1:1\nonClick@http://localhost/chunks/page.js:1:1\nYu@https://cdn.shopify.com/shopifycloud/polaris-2.js:1:1";

    expect(isReadByPolaris(polarisStack)).toBe(true);
    expect(isReadByPolaris(appStack)).toBe(false);
  });

  it("is false when the read comes from the app's own code", () => {
    const stack = "Error\n    at get (app-bridge-stand-in.ts:1:1)\n    at useSaveBarForm (http://localhost/_next/static/chunks/page.js:1:1)";

    expect(isReadByPolaris(stack)).toBe(false);
    expect(isReadByPolaris(undefined)).toBe(false);
  });

  it("is false when Polaris forwarded a click into the app", () => {
    const stack = [
      "Error",
      "    at get (app-bridge-stand-in.ts:1:1)",
      "    at addProducts (http://127.0.0.1:4682/_next/static/chunks/products-section.tsx:1:1)",
      "    at Yu (https://cdn.shopify.com/shopifycloud/polaris-2.js:1:104233)",
    ].join("\n");

    expect(isReadByPolaris(stack)).toBe(false);
  });
});
