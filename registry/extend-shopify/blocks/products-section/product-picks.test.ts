import { describe, expect, it } from "vitest";

import {
  applyProductPicks,
  describeProductChanges,
  formatSelectionLabel,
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

describe("applyProductPicks", () => {
  it("leaves the list alone when the merchant cancels", () => {
    expect(applyProductPicks([SWEATER], undefined)).toEqual({ kind: "unchanged" });
  });

  it("empties the list when the picker returns no products", () => {
    expect(applyProductPicks([SWEATER, SCARF], [])).toEqual({
      kind: "changed",
      products: [],
      addedCount: 0,
      removedCount: 2,
      variantsChangedCount: 0,
    });
  });

  it("drops a product the merchant unticked and keeps the order of the ones that stay", () => {
    expect(applyProductPicks([SWEATER, SCARF, TOTE], [TOTE, SWEATER])).toEqual({
      kind: "changed",
      products: [SWEATER, TOTE],
      addedCount: 0,
      removedCount: 1,
      variantsChangedCount: 0,
    });
  });

  it("appends new products after the ones that stay, skipping duplicates in the same pick", () => {
    expect(applyProductPicks([SWEATER], [SCARF, SWEATER, SCARF, TOTE])).toEqual({
      kind: "changed",
      products: [SWEATER, SCARF, TOTE],
      addedCount: 2,
      removedCount: 0,
      variantsChangedCount: 0,
    });
  });

  it("takes the new variants of a product that stays", () => {
    const sweaterInSmall: ProductPick = {
      ...SWEATER,
      variantIds: ["gid://shopify/ProductVariant/11"],
      variantTitles: ["Small"],
    };

    expect(applyProductPicks([SWEATER, SCARF], [SCARF, sweaterInSmall])).toEqual({
      kind: "changed",
      products: [sweaterInSmall, SCARF],
      addedCount: 0,
      removedCount: 0,
      variantsChangedCount: 1,
    });
  });

  it("reports an added, a removed and a changed product together", () => {
    const sweaterInSmall: ProductPick = { ...SWEATER, variantIds: [SWEATER.variantIds[0]], variantTitles: ["Small"] };

    expect(applyProductPicks([SWEATER, SCARF], [sweaterInSmall, TOTE])).toMatchObject({
      kind: "changed",
      products: [sweaterInSmall, TOTE],
      addedCount: 1,
      removedCount: 1,
      variantsChangedCount: 1,
    });
  });

  it("changes nothing when the picker returns the same products and variants, in any order", () => {
    expect(applyProductPicks([SWEATER, SCARF], [SCARF, SWEATER])).toEqual({ kind: "unchanged" });
  });

  it("stops at the cap and does not count the products that did not fit as added", () => {
    expect(applyProductPicks([SWEATER], [SWEATER, SCARF, TOTE], 2)).toEqual({
      kind: "changed",
      products: [SWEATER, SCARF],
      addedCount: 1,
      removedCount: 0,
      variantsChangedCount: 0,
    });
  });
});

describe("describeProductChanges", () => {
  it("says what was added and removed without saying it was saved", () => {
    expect(describeProductChanges({ addedCount: 2, removedCount: 1, variantsChangedCount: 0 })).toBe(
      "2 products added, 1 removed",
    );
    expect(describeProductChanges({ addedCount: 2, removedCount: 1, variantsChangedCount: 0 })).not.toMatch(/saved/i);
  });

  it("uses the singular, names a removal on its own and separates thousands", () => {
    expect(describeProductChanges({ addedCount: 1, removedCount: 0, variantsChangedCount: 0 })).toBe("1 product added");
    expect(describeProductChanges({ addedCount: 0, removedCount: 2, variantsChangedCount: 0 })).toBe("2 products removed");
    expect(describeProductChanges({ addedCount: 1000, removedCount: 1, variantsChangedCount: 0 })).toBe(
      "1,000 products added, 1 removed",
    );
  });

  it("says when the variants of a product changed", () => {
    expect(describeProductChanges({ addedCount: 0, removedCount: 0, variantsChangedCount: 1 })).toBe(
      "Variants changed on 1 product",
    );
    expect(describeProductChanges({ addedCount: 1, removedCount: 0, variantsChangedCount: 3 })).toBe(
      "1 product added, variants changed on 3 products",
    );
  });
});

describe("formatSelectionLabel", () => {
  it("reads as a count out of the cap", () => {
    expect(formatSelectionLabel(3, 10)).toBe("3 of 10 selected");
  });
});
