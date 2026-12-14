import { describe, expect, it } from "vitest";

import {
  describeProductMerge,
  formatSelectionLabel,
  mergeProductPicks,
  toProductPick,
  toSelectionIds,
  type ProductPick,
} from "./product-picks";

const SWEATER: ProductPick = {
  id: "gid://shopify/Product/1",
  title: "Blue sweater",
  variantIds: ["gid://shopify/ProductVariant/11", "gid://shopify/ProductVariant/12"],
  variantTitles: ["Small", "Large"],
};

const SCARF: ProductPick = {
  id: "gid://shopify/Product/2",
  title: "Wool scarf",
  variantIds: ["gid://shopify/ProductVariant/21"],
  variantTitles: [],
};

const TOTE: ProductPick = {
  id: "gid://shopify/Product/3",
  title: "Canvas tote",
  variantIds: [],
  variantTitles: [],
};

describe("toProductPick", () => {
  it("keeps variant titles when the product has more than the default variant", () => {
    expect(
      toProductPick({
        id: SWEATER.id,
        title: SWEATER.title,
        hasOnlyDefaultVariant: false,
        variants: [
          { id: "gid://shopify/ProductVariant/11", title: "Small" },
          { id: "gid://shopify/ProductVariant/12", title: "Large" },
        ],
      }),
    ).toEqual(SWEATER);
  });

  it("drops the default variant title", () => {
    expect(
      toProductPick({
        id: SCARF.id,
        title: SCARF.title,
        hasOnlyDefaultVariant: true,
        variants: [{ id: "gid://shopify/ProductVariant/21", title: "Default Title" }],
      }),
    ).toEqual(SCARF);
  });
});

describe("toSelectionIds", () => {
  it("sends the product id and its variant ids so the picker opens with the current set", () => {
    expect(toSelectionIds([SWEATER, TOTE])).toEqual([
      {
        id: SWEATER.id,
        variants: [{ id: "gid://shopify/ProductVariant/11" }, { id: "gid://shopify/ProductVariant/12" }],
      },
      { id: TOTE.id },
    ]);
  });
});

describe("mergeProductPicks", () => {
  it("leaves the list alone when the merchant cancels", () => {
    expect(mergeProductPicks([SWEATER], undefined)).toEqual({ kind: "unchanged" });
  });

  it("adds new products, skips duplicates in the same pick, and counts the ones already there", () => {
    expect(mergeProductPicks([SWEATER], [SWEATER, SCARF, SCARF, TOTE])).toEqual({
      kind: "merged",
      products: [SWEATER, SCARF, TOTE],
      addedCount: 2,
      alreadyThereCount: 1,
    });
  });

  it("does not remove a product the picker left out", () => {
    const outcome = mergeProductPicks([SWEATER, SCARF], [SCARF]);

    expect(outcome).toMatchObject({ kind: "merged", addedCount: 0, alreadyThereCount: 1 });
    if (outcome.kind === "merged") expect(outcome.products).toEqual([SWEATER, SCARF]);
  });

  it("stops at the cap and does not count the products that did not fit as added", () => {
    expect(mergeProductPicks([SWEATER], [SCARF, TOTE], 2)).toEqual({
      kind: "merged",
      products: [SWEATER, SCARF],
      addedCount: 1,
      alreadyThereCount: 0,
    });
  });

  it("changes nothing when every picked product is new but the list is already full", () => {
    expect(mergeProductPicks([SWEATER], [SCARF], 1)).toEqual({ kind: "unchanged" });
  });
});

describe("describeProductMerge", () => {
  it("says how many were added and how many were already there, and does not say they were saved", () => {
    expect(describeProductMerge(2, 1)).toBe("2 products added. 1 was already on the list.");
    expect(describeProductMerge(2, 1)).not.toMatch(/saved/i);
  });

  it("uses the singular, leaves a period off a single sentence, and separates thousands", () => {
    expect(describeProductMerge(1, 0)).toBe("1 product added");
    expect(describeProductMerge(0, 2)).toBe("2 were already on the list");
    expect(describeProductMerge(1000, 1)).toBe("1,000 products added. 1 was already on the list.");
  });
});

describe("formatSelectionLabel", () => {
  it("reads as a count out of the cap", () => {
    expect(formatSelectionLabel(3, 10)).toBe("3 of 10 selected");
  });
});
