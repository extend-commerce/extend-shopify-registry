import { describe, expect, it } from "vitest";

import { applyQuery } from "@/registry/extend-shopify/blocks/list-page/list-page-query";
import { PRICE_LIST_CONFIG } from "@/registry/extend-shopify/blocks/list-page/price-list";

import { getListPageScene } from "./list-page-sample-data";

describe("getListPageScene", () => {
  it("has more rows than one page for the data state", () => {
    expect(getListPageScene("data").priceLists.length).toBeGreaterThan(10);
  });

  it("has no rows and is loading for the loading state", () => {
    const scene = getListPageScene("loading");

    expect(scene.priceLists).toEqual([]);
    expect(scene.isLoading).toBe(true);
  });

  it("has no rows and is not loading for the empty state", () => {
    const scene = getListPageScene("empty");

    expect(scene.priceLists).toEqual([]);
    expect(scene.isLoading).toBe(false);
  });

  it("opens the no-matches state with rows that its filters leave out", () => {
    const scene = getListPageScene("no-matches");

    expect(scene.priceLists.length).toBeGreaterThan(0);
    expect(applyQuery(scene.priceLists, scene.initialQuery, PRICE_LIST_CONFIG)).toEqual([]);
  });

  it("gives the worst case long names, an unbroken name and missing values", () => {
    const { priceLists } = getListPageScene("worst-case");

    expect(priceLists.some((priceList) => priceList.name.length > 100)).toBe(true);
    expect(priceLists.some((priceList) => !priceList.name.includes(" "))).toBe(true);
    expect(priceLists.some((priceList) => priceList.customers === null && priceList.currency === null)).toBe(true);
  });
});
