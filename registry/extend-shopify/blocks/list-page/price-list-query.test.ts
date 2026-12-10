import { describe, expect, it } from "vitest";

import { type PriceList } from "./price-list";
import {
  DEFAULT_QUERY,
  PAGE_SIZE,
  applyQuery,
  getCurrencyOptions,
  getPageCount,
  getPageRows,
} from "./price-list-query";

function makePriceList(overrides: Partial<PriceList> & Pick<PriceList, "id" | "name">): PriceList {
  return {
    status: "active",
    customers: 1,
    currency: "USD",
    updatedAt: "2026-01-01",
    ...overrides,
  };
}

const retail = makePriceList({ id: "1", name: "Retail partners", customers: 200, updatedAt: "2026-03-01" });
const europe = makePriceList({ id: "2", name: "Europe wholesale", currency: "EUR", status: "draft", customers: 5, updatedAt: "2026-02-01" });
const unset = makePriceList({ id: "3", name: "Unset", currency: null, customers: null, updatedAt: null });
const rows = [retail, europe, unset];

describe("applyQuery", () => {
  it("finds price lists whose name contains the search, ignoring case and spaces around it", () => {
    const matches = applyQuery(rows, { ...DEFAULT_QUERY, search: "  EUROPE " });

    expect(matches.map((row) => row.id)).toEqual(["2"]);
  });

  it("keeps only the chosen statuses", () => {
    const matches = applyQuery(rows, { ...DEFAULT_QUERY, statuses: ["draft"] });

    expect(matches.map((row) => row.id)).toEqual(["2"]);
  });

  it("drops rows with no currency when a currency is chosen", () => {
    const matches = applyQuery(rows, { ...DEFAULT_QUERY, currencies: ["USD", "EUR"] });

    expect(matches.map((row) => row.id)).toEqual(["1", "2"]);
  });

  it("sorts by most recently updated with missing dates last", () => {
    const sorted = applyQuery(rows, DEFAULT_QUERY);

    expect(sorted.map((row) => row.id)).toEqual(["1", "2", "3"]);
  });

  it("sorts by name from Z to A", () => {
    const sorted = applyQuery(rows, { ...DEFAULT_QUERY, sort: "name-desc" });

    expect(sorted.map((row) => row.name)).toEqual(["Unset", "Retail partners", "Europe wholesale"]);
  });

  it("sorts by most customers with missing counts last", () => {
    const sorted = applyQuery(rows, { ...DEFAULT_QUERY, sort: "customers-desc" });

    expect(sorted.map((row) => row.id)).toEqual(["1", "2", "3"]);
  });

  it("does not change the rows it was given", () => {
    const input = [europe, retail];

    applyQuery(input, { ...DEFAULT_QUERY, sort: "name-asc" });

    expect(input).toEqual([europe, retail]);
  });
});

describe("paging", () => {
  const manyRows = Array.from({ length: PAGE_SIZE * 2 + 1 }, (_, index) =>
    makePriceList({ id: String(index), name: `List ${index}` }),
  );

  it("counts at least one page, even with no rows", () => {
    expect(getPageCount(0)).toBe(1);
  });

  it("rounds the page count up", () => {
    expect(getPageCount(manyRows.length)).toBe(3);
  });

  it("returns the rows of the requested page", () => {
    expect(getPageRows(manyRows, 3).map((row) => row.id)).toEqual(["20"]);
  });

  it("falls back to the last page when the page is past the end", () => {
    expect(getPageRows(manyRows, 9).map((row) => row.id)).toEqual(["20"]);
  });
});

describe("getCurrencyOptions", () => {
  it("lists each currency once, sorted, and skips missing ones", () => {
    expect(getCurrencyOptions([...rows, retail])).toEqual(["EUR", "USD"]);
  });
});
