import { describe, expect, it } from "vitest";

import {
  formatCellText,
  formatDate,
  formatMoney,
  formatNumber,
  formatStatusLabel,
  isCellEmpty,
  NOT_SET,
  toSentenceCase,
} from "./format-cell-value";
import { type TableColumn } from "./table-columns";

function column(format: TableColumn["format"], extra: Partial<TableColumn> = {}): TableColumn {
  return { key: "field", label: "Field", format, ...extra };
}

describe("formatDate", () => {
  it("writes a date as a three-letter month, day and year", () => {
    expect(formatDate("2024-12-11")).toBe("Dec 11, 2024");
  });

  it("drops the time of a date-time", () => {
    expect(formatDate("2024-12-11T23:30:00Z", "UTC")).toBe("Dec 11, 2024");
  });

  it("shows a date-time on the day it is in the viewer's time zone", () => {
    expect(formatDate("2024-12-11T23:30:00-05:00", "America/New_York")).toBe("Dec 11, 2024");
    expect(formatDate("2024-12-11T23:30:00-05:00", "UTC")).toBe("Dec 12, 2024");
    expect(formatDate("2024-12-11T23:30:00Z", "Asia/Karachi")).toBe("Dec 12, 2024");
  });

  it("shows a date without a time as that calendar day in every time zone", () => {
    expect(formatDate("2024-12-11", "America/Los_Angeles")).toBe("Dec 11, 2024");
    expect(formatDate("2024-12-11", "Pacific/Auckland")).toBe("Dec 11, 2024");
  });

  it("shows an impossible date as it is", () => {
    expect(formatDate("2024-02-31", "UTC")).toBe("2024-02-31");
  });

  it("shows text that is not a date as it is", () => {
    expect(formatDate("last week")).toBe("last week");
  });
});

describe("formatMoney", () => {
  it("puts the currency code after the amount", () => {
    expect(formatMoney({ amount: "10000", currencyCode: "USD" })).toBe("$10,000.00 USD");
  });

  it("reads the code from the sibling field for a plain number", () => {
    expect(formatMoney(1234.5, "CAD")).toBe("$1,234.50 CAD");
  });

  it("does not print the code twice for a currency without a symbol", () => {
    expect(formatMoney({ amount: 10, currencyCode: "CHF" })).toBe("10.00 CHF");
  });

  it("shows a negative amount with its sign in front", () => {
    expect(formatMoney({ amount: -5, currencyCode: "EUR" })).toBe("-€5.00 EUR");
  });

  it("shows only the amount when no code is known", () => {
    expect(formatMoney(12)).toBe("12.00");
  });
});

describe("formatNumber", () => {
  it("adds a comma from four digits", () => {
    expect(formatNumber(1234)).toBe("1,234");
    expect(formatNumber(999)).toBe("999");
  });
});

describe("toSentenceCase", () => {
  it.each([
    ["customer.name", "Customer name"],
    ["createdAt", "Created at"],
    ["created_at", "Created at"],
    ["id", "ID"],
    ["order.sku", "Order SKU"],
    ["PARTIALLY_PAID", "Partially paid"],
  ])("turns %s into %s", (text, expected) => {
    expect(toSentenceCase(text)).toBe(expected);
  });
});

describe("formatStatusLabel", () => {
  it("makes a raw status read as a label", () => {
    expect(formatStatusLabel("PARTIALLY_PAID")).toBe("Partially paid");
  });
});

describe("formatCellText", () => {
  it.each([null, undefined, "", "   ", {}])("reads %j as Not set", (value) => {
    expect(formatCellText(column("text"), { field: value })).toBe(NOT_SET);
  });

  it("reads a missing field as Not set", () => {
    expect(formatCellText(column("text"), {})).toBe(NOT_SET);
  });

  it("keeps zero and false, because they are values", () => {
    expect(formatCellText(column("number"), { field: 0 })).toBe("0");
    expect(formatCellText(column("text"), { field: false })).toBe("No");
  });

  it("reads a nested field by its key", () => {
    expect(formatCellText(column("text", { key: "customer.name" }), { customer: { name: "Ada" } })).toBe("Ada");
  });

  it("prefers a field of the row that has a dot in its name", () => {
    expect(formatCellText(column("text", { key: "customer.name" }), { "customer.name": "Grace", customer: { name: "Ada" } })).toBe("Grace");
  });

  it("shows a list as its length in a count column, and an empty list as 0", () => {
    expect(formatCellText(column("count"), { field: ["a", "b", "c"] })).toBe("3");
    expect(formatCellText(column("count"), { field: [] })).toBe("0");
  });

  it("reads an empty list as Not set outside a count column", () => {
    expect(formatCellText(column("text"), { field: [] })).toBe(NOT_SET);
    expect(isCellEmpty(column("text"), { field: [] })).toBe(true);
  });

  it("reads the currency code of a plain amount from its sibling field", () => {
    expect(formatCellText(column("money", { currencyKey: "currency" }), { field: 5, currency: "GBP" })).toBe("£5.00 GBP");
  });

  it("shows an object that is not money as JSON text", () => {
    expect(formatCellText(column("text"), { field: { a: 1 } })).toBe('{"a":1}');
  });
});
