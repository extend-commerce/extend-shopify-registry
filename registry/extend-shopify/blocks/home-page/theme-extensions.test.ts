import { describe, expect, it, vi } from "vitest";

import { loadThemeExtensions, summarizeThemeExtensions } from "./theme-extensions";

type AppExtension = Parameters<typeof summarizeThemeExtensions>[0][number];

const THEME: AppExtension = {
  handle: "price-lists",
  type: "theme_app_extension",
  activations: [
    { target: "section", handle: "price-list", name: "Price list", status: "active", activations: [] },
    { target: "head", handle: "price-embed", name: "Price embed", status: "available", activations: [] },
    { target: "body", handle: "old-embed", name: "Old embed", status: "unavailable", activations: [] },
  ],
};

const UI_EXTENSION: AppExtension = {
  handle: "loyalty",
  type: "ui_extension",
  activations: [{ target: "admin.product-details.block.render" }],
};

describe("summarizeThemeExtensions", () => {
  it("reads each theme block’s status and skips UI extensions", () => {
    expect(summarizeThemeExtensions([UI_EXTENSION, THEME])).toEqual([
      { id: "price-lists/price-list", name: "Price list", isOn: true, isUnavailable: false },
      { id: "price-lists/price-embed", name: "Price embed", isOn: false, isUnavailable: false },
      { id: "price-lists/old-embed", name: "Old embed", isOn: false, isUnavailable: true },
    ]);
  });

  it("returns nothing when the app has no theme app extension", () => {
    expect(summarizeThemeExtensions([UI_EXTENSION])).toEqual([]);
  });
});

describe("loadThemeExtensions", () => {
  it("asks app.extensions() and returns the theme blocks", async () => {
    const extensions = vi.fn(() => Promise.resolve([THEME]));
    Object.assign(globalThis, { shopify: { app: { extensions } } });

    await expect(loadThemeExtensions()).resolves.toEqual([
      { id: "price-lists/price-list", name: "Price list", isOn: true, isUnavailable: false },
      { id: "price-lists/price-embed", name: "Price embed", isOn: false, isUnavailable: false },
      { id: "price-lists/old-embed", name: "Old embed", isOn: false, isUnavailable: true },
    ]);
    expect(extensions).toHaveBeenCalledOnce();
  });
});
