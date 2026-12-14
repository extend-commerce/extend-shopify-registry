import { describe, expect, it } from "vitest";

import { EMPTY_CREATE_PRICE_LIST, validateCreatePriceList } from "@/registry/extend-shopify/blocks/create-page/create-price-list";

import { getCreatePageScene } from "./create-page-sample-data";

describe("getCreatePageScene", () => {
  it("opens on an empty price list in the untouched state", () => {
    const scene = getCreatePageScene("untouched");

    expect(scene.fields.name).toBe("");
    expect(scene.fields.catalogUrl).toBe("");
    expect(scene.products).toEqual([]);
    expect(scene.save).toBe("succeed");
  });

  it("fills the form and leaves products empty when nothing is picked", () => {
    const scene = getCreatePageScene("nothing-picked");

    expect(scene.products).toEqual([]);
    expect(scene.fields.name).toBe("Spring wholesale");
    expect(scene.draft).toBeUndefined();
  });

  it("opens the dirty state on a typed draft that is not saved, so the save bar is already showing", () => {
    const scene = getCreatePageScene("dirty");

    expect(scene.fields.name).toBe("");
    expect(scene.draft?.name).toBe("Spring wholesale");
  });

  it("opens the invalid state with an empty name and a URL that is not a full URL", () => {
    const draft = getCreatePageScene("invalid").draft;

    expect(draft?.name).toBe("");
    expect(validateCreatePriceList(draft ?? EMPTY_CREATE_PRICE_LIST)).toEqual({
      name: "Enter a price list name",
      catalogUrl: "Enter a full URL, like https://example.com/prices",
    });
  });

  it("opens the saving, save failed, unfinished and created states on a valid draft, so one press of Save shows each", () => {
    for (const state of ["saving", "save-failed", "unfinished", "created"]) {
      const draft = getCreatePageScene(state).draft;

      expect(validateCreatePriceList(draft ?? EMPTY_CREATE_PRICE_LIST), state).toEqual({});
      expect(draft?.name, state).not.toBe("");
    }
  });

  it("loads hundreds of products with different, realistic names in the many products state", () => {
    const titles = getCreatePageScene("many-products").products.map((product) => product.title);

    expect(titles.length).toBeGreaterThan(100);
    expect(new Set(titles).size).toBe(titles.length);
    expect(titles.some((title) => /^Product \d+$/.test(title))).toBe(false);
  });

  it("makes the save fail, hang or run slowly only in those states", () => {
    expect(getCreatePageScene("save-failed").save).toBe("fail");
    expect(getCreatePageScene("unfinished").save).toBe("hang");
    expect(getCreatePageScene("saving").save).toBe("slow");
    expect(getCreatePageScene("created").save).toBe("succeed");
  });

  it("breaks the layout on purpose in the worst case: a long name, the percent field and hundreds of products", () => {
    const scene = getCreatePageScene("worst-case");

    expect(scene.fields.name.length).toBeGreaterThan(100);
    expect(scene.fields.adjustment).toBe("percent");
    expect(scene.products.length).toBeGreaterThan(100);
    expect(scene.products[0]?.title.length).toBeGreaterThan(40);
    expect(scene.products[0]?.variantTitles[0]?.length).toBeGreaterThan(20);
  });

  it("falls back to the empty price list for a state it does not know", () => {
    expect(getCreatePageScene("exploding").fields.name).toBe("");
  });
});
