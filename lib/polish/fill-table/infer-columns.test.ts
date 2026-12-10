import { describe, expect, it } from "vitest";

import { inferColumns, type InferredColumn } from "./infer-columns";

function columnFor(rows: Record<string, unknown>[], key: string): InferredColumn {
  const column = inferColumns(rows).find((candidate) => candidate.key === key);
  if (!column) throw new Error(`No column ${key}`);
  return column;
}

function formatOf(values: unknown[]): string {
  return columnFor(values.map((value) => ({ field: value })), "field").format;
}

describe("column order, labels and flattening", () => {
  it("makes one column per field, in the order the fields first appear", () => {
    const columns = inferColumns([{ b: 1, a: "x" }, { c: true, a: "y" }]);

    expect(columns.map((column) => column.key)).toEqual(["b", "a", "c"]);
  });

  it("writes labels in sentence case from the key", () => {
    const columns = inferColumns([{ createdAt: "x", customer: { first_name: "Ada" }, id: 1 }]);

    expect(columns.map((column) => column.label)).toEqual(["Created at", "Customer first name", "ID"]);
  });

  it("flattens a nested field one level into a customer.name column", () => {
    const columns = inferColumns([{ customer: { name: "Ada" } }, { customer: { name: "Grace" } }]);

    expect(columns.map((column) => column.key)).toEqual(["customer.name"]);
  });

  it("returns no columns for rows without fields", () => {
    expect(inferColumns([{}, {}])).toEqual([]);
  });
});

describe("dates", () => {
  it("reads ISO dates and date-times as date columns", () => {
    expect(formatOf(["2024-12-11", "2024-11-02T10:30:00Z"])).toBe("date");
    expect(formatOf(["2024-12-11T10:30:00.123+05:00"])).toBe("date");
  });

  it("does not read impossible or numeric-only dates as dates", () => {
    expect(formatOf(["2024-13-45"])).toBe("text");
    expect(formatOf(["2024-02-31"])).toBe("text");
    expect(formatOf(["2023-02-29"])).toBe("text");
    expect(formatOf(["2024-04-31T10:00:00Z"])).toBe("text");
    expect(formatOf(["2024-12-11T25:00:00Z"])).toBe("text");
    expect(formatOf(["2024-02-29"])).toBe("date");
    expect(formatOf(["12/11/2024"])).toBe("text");
  });

  it("does not make a date column of dates mixed with other text", () => {
    expect(formatOf(["2024-12-11", "soon"])).toBe("text");
  });
});

describe("numbers", () => {
  it("reads a column of numbers as a number column aligned to the end", () => {
    const column = columnFor([{ field: 1 }, { field: 2.5 }], "field");

    expect(column).toMatchObject({ format: "number", alignment: "end" });
  });

  it("keeps numbers as text when the key is an identifier, so no comma is added", () => {
    expect(columnFor([{ order_id: 1234567 }], "order_id").format).toBe("text");
    expect(columnFor([{ sku: 1234567 }], "sku").format).toBe("text");
  });

  it.each([
    ["orderNumber", 1001],
    ["order_no", 1001],
    ["year", 2024],
    ["zipCode", 90210],
    ["postal_code", 12345],
    ["trackingNumber", 1234567],
    ["barcode", 1234567890],
    ["phoneNumber", 5551234567],
  ])("keeps %s as text, so %d gets no thousands separator", (key, value) => {
    expect(columnFor([{ [key]: value }, { [key]: value + 1 }], key).format).toBe("text");
  });

  it("still reads a quantity or a price as a number", () => {
    expect(columnFor([{ quantity: 1500 }], "quantity").format).toBe("number");
    expect(columnFor([{ yearlyTotal: 2024.5 }], "yearlyTotal").format).toBe("number");
    expect(columnFor([{ year: 2024.5 }], "year").format).toBe("number");
  });

  it("does not read numbers mixed with text as numbers", () => {
    expect(formatOf([1, "two"])).toBe("text");
  });

  it("ignores empty values when it decides", () => {
    expect(formatOf([1, null, undefined, "", 3])).toBe("number");
  });

  it("makes a column with only empty values a text column", () => {
    expect(formatOf([null, "", undefined])).toBe("text");
  });
});

describe("counts", () => {
  it("shows a column of arrays as a count aligned to the end", () => {
    const column = columnFor([{ tags: ["a", "b"] }, { tags: [] }, { tags: null }], "tags");

    expect(column).toMatchObject({ format: "count", alignment: "end" });
  });

  it("does not make a count of arrays mixed with other values", () => {
    expect(formatOf([["a"], "b"])).toBe("text");
  });
});

describe("money", () => {
  it("reads Shopify's MoneyV2 object as one money column", () => {
    const columns = inferColumns([{ total: { amount: "10.00", currencyCode: "USD" } }, { total: { amount: "5.50", currencyCode: "EUR" } }]);

    expect(columns).toHaveLength(1);
    expect(columns[0]).toMatchObject({ key: "total", format: "money", alignment: "end", isHidden: false });
  });

  it("reads a money object one level down, as in order.total", () => {
    const columns = inferColumns([{ order: { total: { amount: 3, currencyCode: "USD" } } }]);

    expect(columns.map((column) => [column.key, column.format])).toEqual([["order.total", "money"]]);
  });

  it("reads an amount next to a currency code as money and hides the currency column", () => {
    const columns = inferColumns([
      { name: "A", price: 10, currency: "USD" },
      { name: "B", price: 12.5, currency: "CAD" },
    ]);

    expect(columns.find((column) => column.key === "price")).toMatchObject({ format: "money", currencyKey: "currency" });
    expect(columns.find((column) => column.key === "currency")).toMatchObject({ isHidden: true });
  });

  it("reads an amount held as a decimal string, and a currencyCode field", () => {
    const columns = inferColumns([{ total_price: "19.99", currencyCode: "GBP" }]);

    expect(columns.find((column) => column.key === "total_price")).toMatchObject({ format: "money", currencyKey: "currencyCode" });
  });

  it("looks for the currency field beside the amount, in the same nested object", () => {
    const columns = inferColumns([{ line: { price: 4, currency: "USD" }, currency: "EUR" }]);

    expect(columns.find((column) => column.key === "line.price")?.currencyKey).toBe("line.currency");
  });

  it("keeps a number as a plain number when no currency field sits beside it", () => {
    expect(columnFor([{ price: 10 }], "price").format).toBe("number");
  });

  it("keeps a number whose name is not about money as a number, even with a currency field", () => {
    const columns = inferColumns([{ quantity: 3, currency: "USD" }]);

    expect(columns.find((column) => column.key === "quantity")?.format).toBe("number");
    expect(columns.find((column) => column.key === "currency")?.isHidden).toBe(false);
  });

  it("keeps a currency field that holds something other than codes", () => {
    expect(columnFor([{ price: 10, currency: "dollars" }], "price").format).toBe("number");
  });

  it("flattens an object with other fields, then reads its amount beside its currency code", () => {
    const columns = inferColumns([{ field: { amount: 10, currencyCode: "USD", note: "x" } }]);

    expect(columns.map((column) => [column.key, column.format, column.isHidden])).toEqual([
      ["field.amount", "money", false],
      ["field.currencyCode", "text", true],
      ["field.note", "text", false],
    ]);
  });

  it("shows a currency column that no amount uses as text, not as status badges", () => {
    const rows = ["USD", "EUR", "USD", "EUR", "USD"].map((currency) => ({ name: "x", currency }));

    expect(columnFor(rows, "currency").format).toBe("text");
  });
});

describe("status", () => {
  const statusRows = (values: string[]) => values.map((value) => ({ field: value }));

  it("reads a field named status with a few short values as a status", () => {
    const column = columnFor([{ status: "ACTIVE" }, { status: "DRAFT" }], "status");

    expect(column.format).toBe("status");
  });

  it("reads a field with another name when 2 to 6 values repeat", () => {
    expect(columnFor(statusRows(["open", "closed", "open", "closed", "open", "open"]), "field").format).toBe("status");
  });

  it("does not read values that never repeat as status", () => {
    expect(columnFor(statusRows(["Ada", "Grace", "Linus"]), "field").format).toBe("text");
  });

  it("does not read more than 6 different values as status when the name gives no hint", () => {
    const values = ["a", "b", "c", "d", "e", "f", "g"].flatMap((value) => [value, value]);

    expect(columnFor(statusRows(values), "field").format).toBe("text");
  });

  it("does not read long or many-word values as status", () => {
    expect(columnFor([{ status: "waiting for the warehouse to confirm" }], "status").format).not.toBe("status");
  });

  it("gives a tone to obvious statuses and neutral to the rest", () => {
    const column = columnFor(
      ["ACTIVE", "pending", "Failed", "scheduled", "draft", "PARTIALLY_PAID"].map((status) => ({ status })),
      "status",
    );

    expect(column.statusTones).toEqual({
      ACTIVE: "success",
      pending: "warning",
      Failed: "critical",
      scheduled: "info",
      draft: "neutral",
      PARTIALLY_PAID: "warning",
    });
  });

  it("keeps a value like __proto__ as plain data", () => {
    const column = columnFor([{ status: "__proto__" }], "status");

    expect(Object.keys(column.statusTones ?? {})).toEqual(["__proto__"]);
  });
});

describe("fields named like Object.prototype members", () => {
  it("keeps fields called constructor and toString as columns", () => {
    const columns = inferColumns([{ constructor: "Acme", toString: "x", nested: { constructor: "y" } }]);

    expect(columns.map((column) => column.key)).toEqual(["constructor", "toString", "nested.constructor"]);
  });

  it("does not read a missing constructor field as a value from the prototype", () => {
    const columns = inferColumns([{ constructor: "Acme" }, { name: "B" }]);

    expect(columns.find((column) => column.key === "constructor")?.format).toBe("text");
  });
});

describe("long text and text", () => {
  it("reads strings longer than 60 characters as long text", () => {
    expect(formatOf(["x".repeat(61)])).toBe("long-text");
    expect(formatOf(["x".repeat(60)])).toBe("text");
  });

  it("shows booleans and mixed values as text", () => {
    expect(formatOf([true, false])).toBe("text");
  });

  it("shows an object nested deeper than one level as text", () => {
    const column = columnFor([{ a: { b: { c: 1 } } }], "a.b");

    expect(column.format).toBe("text");
    expect(column.alignment).toBe("start");
  });
});
