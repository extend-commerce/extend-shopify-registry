import { describe, expect, it } from "vitest";

import { DEFAULT_RESOURCE, deriveListPageConfig } from "./derive-list-page-config";
import { inferColumns, toTableColumn } from "./infer-columns";

const ORDER_RESOURCE = { singular: "order", plural: "orders" };

function configFor(rows: Record<string, unknown>[], resource = ORDER_RESOURCE) {
  const columns = inferColumns(rows).filter((column) => !column.isHidden).map(toTableColumn);
  return deriveListPageConfig({ columns, rows, resource });
}

const ORDERS = [
  {
    name: "#1001",
    createdAt: "2024-12-11T10:30:00Z",
    customer: { name: "Ada" },
    total: { amount: "20.00", currencyCode: "USD" },
    status: "PAID",
    items: [1, 2],
    note: "x",
  },
  {
    name: "#1002",
    createdAt: "2024-12-09",
    customer: { name: "Grace" },
    total: { amount: "5.00", currencyCode: "CAD" },
    status: "PENDING",
    items: [],
    note: "y",
  },
];

describe("deriveListPageConfig", () => {
  const config = configFor(ORDERS);

  it("keeps the resource it is given", () => {
    expect(config.resource).toEqual(ORDER_RESOURCE);
  });

  it("makes search cover the text columns only", () => {
    expect(config.searchKeys).toEqual(["name", "customer.name", "note"]);
  });

  it("makes a status filter of each status column", () => {
    expect(config.filters).toContainEqual({ key: "status", label: "Status", kind: "status" });
  });

  it("makes a currency filter that reads the currency code of a money object", () => {
    expect(config.filters).toContainEqual({ key: "total.currencyCode", label: "Currency", kind: "currency" });
  });

  it("makes a currency filter of the currency field beside an amount", () => {
    const paired = configFor([{ name: "A", price: 10, currency: "USD" }]);

    expect(paired.filters).toEqual([{ key: "currency", label: "Currency", kind: "currency" }]);
  });

  it("makes a currency filter of a text column that holds only currency codes", () => {
    const own = configFor([{ name: "A", code: "USD" }, { name: "B", code: "EUR" }]);

    expect(own.filters).toEqual([{ key: "code", label: "Code", kind: "currency" }]);
  });

  it("names each currency filter after its column when there are several", () => {
    const several = configFor([
      { a: { amount: 1, currencyCode: "USD" }, b: { amount: 2, currencyCode: "EUR" } },
    ]);

    expect(several.filters.map((filter) => filter.label)).toEqual(["A currency", "B currency"]);
  });

  it("offers sorts for text, date, money and count columns, and not for status or long text", () => {
    expect(config.sorts.map((option) => option.key)).toEqual([
      "name", "name", "createdAt", "createdAt", "customer.name", "customer.name", "total", "total", "items", "items", "note", "note",
    ]);
    expect(config.sorts.some((option) => option.key === "status")).toBe(false);
  });

  it("words sort options for the kind of column", () => {
    const labels = config.sorts.map((option) => option.label);

    expect(labels).toContain("Name, A–Z");
    expect(labels).toContain("Name, Z–A");
    expect(labels).toContain("Created at, newest first");
    expect(labels).toContain("Created at, oldest first");
    expect(labels).toContain("Total, high to low");
    expect(labels).toContain("Items, low to high");
  });

  it("starts with the newest date first", () => {
    expect(config.defaultSortId).toBe("createdAt:desc");
  });

  it("keeps the order of the rows when there is no date column", () => {
    expect(configFor([{ name: "A" }]).defaultSortId).toBe("");
  });

  it("has no search and no filters for rows without text, status or currency", () => {
    const numbers = configFor([{ a: 1, b: 2 }]);

    expect(numbers.searchKeys).toEqual([]);
    expect(numbers.filters).toEqual([]);
  });

  it("falls back to item and items", () => {
    expect(DEFAULT_RESOURCE).toEqual({ singular: "item", plural: "items" });
  });
});
