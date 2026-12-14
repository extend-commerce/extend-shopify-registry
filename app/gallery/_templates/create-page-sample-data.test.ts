import { describe, expect, it } from "vitest";

import { getCreatePageScene } from "./create-page-sample-data";

describe("getCreatePageScene", () => {
  it("opens on an empty price list in the untouched state", () => {
    const scene = getCreatePageScene("untouched");

    expect(scene.fields.name).toBe("");
    expect(scene.fields.catalogUrl).toBe("");
    expect(scene.products).toEqual([]);
    expect(scene.save).toBe("succeed");
  });

  it("fills the form and leaves products empty when nothing is picked, and when the merchant is about to edit", () => {
    expect(getCreatePageScene("nothing-picked").products).toEqual([]);
    expect(getCreatePageScene("dirty").fields.name).toBe("Spring wholesale");
    expect(getCreatePageScene("invalid").fields.catalogUrl).toBe("https://example.com/prices");
  });

  it("loads hundreds of products in the many products state", () => {
    expect(getCreatePageScene("many-products").products.length).toBeGreaterThan(100);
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
