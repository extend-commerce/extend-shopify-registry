import { describe, expect, it } from "vitest";

import { clampProductPage, filterProductPicks, formatProductPageLabel, getProductPage, PRODUCT_PAGE_SIZE } from "./product-list";
import { type ProductPick } from "./product-picks";

function makeProducts(count: number): ProductPick[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `gid://shopify/Product/${index + 1}`,
    title: `Product ${index + 1}`,
    variantIds: [],
    variantTitles: index === 0 ? ["Small", "Large"] : [],
  }));
}

describe("filterProductPicks", () => {
  const products = makeProducts(3);

  it("keeps every product when the search is empty or only spaces", () => {
    expect(filterProductPicks(products, "  ")).toHaveLength(3);
  });

  it("matches a title or a variant title, and ignores case", () => {
    expect(filterProductPicks(products, "product 2").map((product) => product.id)).toEqual(["gid://shopify/Product/2"]);
    expect(filterProductPicks(products, "large").map((product) => product.id)).toEqual(["gid://shopify/Product/1"]);
  });
});

describe("product pages", () => {
  const products = makeProducts(25);

  it("shows one page of products and clamps a page that is past the end", () => {
    expect(getProductPage(products, 1)).toHaveLength(PRODUCT_PAGE_SIZE);
    expect(getProductPage(products, 3)).toHaveLength(5);
    expect(getProductPage(products, 9).at(-1)?.title).toBe("Product 25");
    expect(clampProductPage(0, products.length)).toBe(1);
  });

  it("writes the page position with a comma once the count needs one", () => {
    expect(formatProductPageLabel(1, 1000)).toBe("1 of 1,000");
  });
});
