import { describe, expect, it } from "vitest";

import {
  PAGE_SIZE,
  applyQuery,
  createDefaultQuery,
  describeFilterChip,
  getFilterOptions,
  getFilterValues,
  getPageCount,
  getPageRows,
  hasActiveFilters,
} from "./list-page-query";
import { PRICE_LIST_CONFIG, type PriceList } from "./price-list";

const DEFAULT_QUERY = createDefaultQuery(PRICE_LIST_CONFIG);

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

function find(query: Partial<typeof DEFAULT_QUERY>, input: PriceList[] = rows): string[] {
  return applyQuery(input, { ...DEFAULT_QUERY, ...query }, PRICE_LIST_CONFIG).map((row) => row.id);
}

describe("applyQuery", () => {
  it("finds rows whose searched columns contain the search, ignoring case and spaces around it", () => {
    expect(find({ search: "  EUROPE " })).toEqual(["2"]);
  });

  it("searches only the columns the config names", () => {
    expect(find({ search: "draft" })).toEqual([]);
  });

  it("searches every text column the config names", () => {
    const config = { ...PRICE_LIST_CONFIG, searchKeys: ["name", "currency"] };

    const matches = applyQuery(rows, { ...DEFAULT_QUERY, search: "eur" }, config);

    expect(matches.map((row) => row.id)).toEqual(["2"]);
  });

  it("keeps only the chosen statuses", () => {
    expect(find({ filters: { status: ["draft"] } })).toEqual(["2"]);
  });

  it("drops rows with no currency when a currency is chosen", () => {
    expect(find({ filters: { currency: ["USD", "EUR"] } })).toEqual(["1", "2"]);
  });

  it("applies every filter at once", () => {
    expect(find({ filters: { status: ["draft"], currency: ["USD"] } })).toEqual([]);
  });

  it("sorts by most recently updated with missing dates last", () => {
    expect(find({})).toEqual(["1", "2", "3"]);
  });

  it("sorts by name from Z to A", () => {
    const sorted = applyQuery(rows, { ...DEFAULT_QUERY, sort: "name-desc" }, PRICE_LIST_CONFIG);

    expect(sorted.map((row) => row.name)).toEqual(["Unset", "Retail partners", "Europe wholesale"]);
  });

  it("sorts by most customers with missing counts last", () => {
    expect(find({ sort: "customers-desc" })).toEqual(["1", "2", "3"]);
  });

  it("puts missing values last when sorting the other way too", () => {
    const config = {
      ...PRICE_LIST_CONFIG,
      sorts: [{ id: "customers-asc", label: "Fewest customers", key: "customers", direction: "asc" as const }],
    };

    const sorted = applyQuery(rows, { ...DEFAULT_QUERY, sort: "customers-asc" }, config);

    expect(sorted.map((row) => row.id)).toEqual(["2", "1", "3"]);
  });

  it("keeps the order the rows come in when the sort is empty", () => {
    expect(find({ sort: "" }, [europe, retail])).toEqual(["2", "1"]);
  });

  it("sorts money by its amount and lists by their length", () => {
    const config = {
      ...PRICE_LIST_CONFIG,
      columns: [
        { key: "total", label: "Total", format: "money" as const },
        { key: "items", label: "Items", format: "count" as const },
      ],
      sorts: [
        { id: "total", label: "Total", key: "total", direction: "desc" as const },
        { id: "items", label: "Items", key: "items", direction: "asc" as const },
      ],
    };
    const orders = [
      { id: "a", total: { amount: "9.00", currencyCode: "USD" }, items: [1, 2, 3] },
      { id: "b", total: { amount: "120.00", currencyCode: "USD" }, items: [1] },
    ];

    expect(applyQuery(orders, { ...DEFAULT_QUERY, sort: "total" }, config).map((row) => row.id)).toEqual(["b", "a"]);
    expect(applyQuery(orders, { ...DEFAULT_QUERY, sort: "items" }, config).map((row) => row.id)).toEqual(["b", "a"]);
  });

  it("reads nested fields by key", () => {
    const config = { ...PRICE_LIST_CONFIG, searchKeys: ["customer.name"] };
    const nested = [{ id: "1", customer: { name: "Ada" } }, { id: "2", customer: { name: "Grace" } }];

    expect(applyQuery(nested, { ...DEFAULT_QUERY, search: "gra" }, config).map((row) => row.id)).toEqual(["2"]);
  });

  it("does not change the rows it was given", () => {
    const input = [europe, retail];

    applyQuery(input, { ...DEFAULT_QUERY, sort: "name-asc" }, PRICE_LIST_CONFIG);

    expect(input).toEqual([europe, retail]);
  });
});

describe("filters", () => {
  it("reads the values of a filter, and none for a filter that is not set", () => {
    const query = { ...DEFAULT_QUERY, filters: { status: ["draft"] } };

    expect(getFilterValues(query, "status")).toEqual(["draft"]);
    expect(getFilterValues(query, "currency")).toEqual([]);
    expect(getFilterValues(query, "__proto__")).toEqual([]);
  });

  it("knows when a filter is active", () => {
    expect(hasActiveFilters(DEFAULT_QUERY)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_QUERY, filters: { status: [] } })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_QUERY, filters: { status: ["draft"] } })).toBe(true);
  });

  it("lists every status of the column as an option, with a label", () => {
    const [statusFilter] = PRICE_LIST_CONFIG.filters;

    expect(getFilterOptions(statusFilter, PRICE_LIST_CONFIG, rows)).toEqual([
      { value: "active", label: "Active" },
      { value: "draft", label: "Draft" },
      { value: "scheduled", label: "Scheduled" },
    ]);
  });

  it("lists each currency once, sorted, and skips missing ones", () => {
    const currencyFilter = PRICE_LIST_CONFIG.filters[1];

    expect(getFilterOptions(currencyFilter, PRICE_LIST_CONFIG, [...rows, retail])).toEqual([
      { value: "EUR", label: "EUR" },
      { value: "USD", label: "USD" },
    ]);
  });

  it("reads the currency code of a money object by its path", () => {
    const filter = { key: "total.currencyCode", label: "Currency", kind: "currency" as const };
    const orders = [{ total: { amount: "1", currencyCode: "CAD" } }, { total: { amount: "2", currencyCode: "USD" } }];

    expect(getFilterOptions(filter, PRICE_LIST_CONFIG, orders).map((option) => option.value)).toEqual(["CAD", "USD"]);
    expect(applyQuery(orders, { ...DEFAULT_QUERY, filters: { "total.currencyCode": ["USD"] } }, { ...PRICE_LIST_CONFIG, filters: [filter] })).toEqual([orders[1]]);
  });

  it("words a chip as the label, then the values", () => {
    const [statusFilter, currencyFilter] = PRICE_LIST_CONFIG.filters;

    expect(describeFilterChip(statusFilter, ["active", "draft"])).toBe("Status: active, draft");
    expect(describeFilterChip(currencyFilter, ["USD"])).toBe("Currency: USD");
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
