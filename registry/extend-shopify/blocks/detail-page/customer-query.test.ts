import { describe, expect, it } from "vitest";

import { PAGE_SIZE, clampPage, filterCustomers, getPageCount, getPageRows } from "./customer-query";
import { type PriceListCustomer } from "./price-list-detail";

function makeCustomers(count: number): PriceListCustomer[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `customer-${index + 1}`,
    name: `Customer ${index + 1}`,
    email: index % 2 === 0 ? `customer${index + 1}@example.com` : null,
  }));
}

describe("filterCustomers", () => {
  const customers: PriceListCustomer[] = [
    { id: "1", name: "Amelia Stone", email: "amelia@example.com" },
    { id: "2", name: "Noah Ward", email: null },
  ];

  it("keeps every customer when the search is empty", () => {
    expect(filterCustomers(customers, "  ")).toHaveLength(2);
  });

  it("matches the name or the email without regard to case", () => {
    expect(filterCustomers(customers, "NOAH").map((customer) => customer.id)).toEqual(["2"]);
    expect(filterCustomers(customers, "amelia@").map((customer) => customer.id)).toEqual(["1"]);
  });

  it("returns nothing when no customer matches", () => {
    expect(filterCustomers(customers, "zzz")).toEqual([]);
  });
});

describe("paging", () => {
  it("counts at least one page, even with no rows", () => {
    expect(getPageCount(0)).toBe(1);
    expect(getPageCount(PAGE_SIZE)).toBe(1);
    expect(getPageCount(PAGE_SIZE + 1)).toBe(2);
  });

  it("returns the rows of the page asked for", () => {
    const rows = getPageRows(makeCustomers(25), 3);

    expect(rows.map((row) => row.id)).toEqual(["customer-21", "customer-22", "customer-23", "customer-24", "customer-25"]);
  });

  it("falls back to the last page when the page is past the end", () => {
    expect(clampPage(5, 25)).toBe(3);
    expect(getPageRows(makeCustomers(25), 9)).toHaveLength(5);
  });
});
