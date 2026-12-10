import { describe, expect, it } from "vitest";

import {
  getAlignment,
  getHeaderFormat,
  getListSlot,
  isMoneyValue,
  readCellValue,
  type ColumnFormat,
  type TableColumn,
} from "./table-columns";

function columnOf(format: ColumnFormat): TableColumn {
  return { key: format, label: format, format };
}

describe("isMoneyValue", () => {
  it("accepts Shopify's MoneyV2, with the amount as a string or a number", () => {
    expect(isMoneyValue({ amount: "10.0", currencyCode: "USD" })).toBe(true);
    expect(isMoneyValue({ amount: 10, currencyCode: "USD" })).toBe(true);
  });

  it.each([
    { amount: "ten", currencyCode: "USD" },
    { amount: 10, currencyCode: "usd" },
    { amount: 10, currencyCode: "USD", extra: 1 },
    { amount: 10 },
    "10 USD",
    null,
  ])("rejects %j", (value) => {
    expect(isMoneyValue(value)).toBe(false);
  });
});

describe("readCellValue", () => {
  it("walks a dotted key through nested objects", () => {
    expect(readCellValue({ a: { b: { c: 1 } } }, "a.b.c")).toBe(1);
  });

  it("reads a field named like an Object.prototype member, and not one the row lacks", () => {
    expect(readCellValue({ constructor: "Acme" }, "constructor")).toBe("Acme");
    expect(readCellValue({ name: "A" }, "constructor")).toBeUndefined();
    expect(readCellValue({ customer: { toString: "x" } }, "customer.toString")).toBe("x");
    expect(readCellValue({ customer: { name: "A" } }, "customer.constructor")).toBeUndefined();
  });

  it("returns undefined when the path breaks", () => {
    expect(readCellValue({ a: 1 }, "a.b")).toBeUndefined();
    expect(readCellValue({}, "a.b")).toBeUndefined();
  });
});

describe("alignment", () => {
  it.each<[ColumnFormat, "start" | "end", "base" | "numeric" | "currency"]>([
    ["number", "end", "numeric"],
    ["count", "end", "numeric"],
    ["money", "end", "currency"],
    ["text", "start", "base"],
    ["date", "start", "base"],
    ["status", "start", "base"],
    ["long-text", "start", "base"],
  ])("puts %s at the %s with header format %s", (format, alignment, headerFormat) => {
    expect(getAlignment(format)).toBe(alignment);
    expect(getHeaderFormat(format)).toBe(headerFormat);
  });
});

describe("getListSlot", () => {
  it("makes the first column primary and the first status column secondary", () => {
    const columns = [columnOf("text"), columnOf("number"), columnOf("status"), columnOf("date")];

    expect(columns.map((_, index) => getListSlot(columns, index))).toEqual(["primary", "labeled", "secondary", "labeled"]);
  });

  it("keeps a status in the first column primary", () => {
    const columns = [columnOf("status"), columnOf("text")];

    expect(columns.map((_, index) => getListSlot(columns, index))).toEqual(["primary", "labeled"]);
  });
});
