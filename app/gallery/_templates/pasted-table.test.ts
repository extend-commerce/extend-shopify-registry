import { describe, expect, it } from "vitest";

import { readPastedTable } from "./pasted-table";

const RESOURCE = { singular: "order", plural: "orders" };

describe("readPastedTable", () => {
  it("is blank for empty text", () => {
    expect(readPastedTable("  ", RESOURCE)).toEqual({ outcome: "blank" });
  });

  it("explains invalid JSON", () => {
    expect(readPastedTable("[{", RESOURCE)).toMatchObject({
      outcome: "invalid",
      message: expect.stringMatching(/^That is not valid JSON\./),
    });
  });

  it("gives the config fill_table would write, and flattened rows", () => {
    const table = readPastedTable(JSON.stringify([{ customer: { name: "Ada" }, price: 5, currency: "USD" }]), RESOURCE);

    expect(table).toMatchObject({ outcome: "rows", rows: [{ "customer.name": "Ada", price: 5, currency: "USD" }] });
    expect(table.outcome === "rows" && table.config.columns.map((column) => column.key)).toEqual(["customer.name", "price"]);
    expect(table.outcome === "rows" && table.config.resource).toEqual(RESOURCE);
    expect(table.outcome === "rows" && table.config.filters.map((filter) => filter.kind)).toEqual(["currency"]);
  });

  it("rejects rows that have no fields", () => {
    expect(readPastedTable("[{}, {}]", RESOURCE)).toMatchObject({ outcome: "invalid", message: expect.stringContaining("no fields") });
  });
});
