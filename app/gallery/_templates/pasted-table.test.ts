import { describe, expect, it } from "vitest";

import { readPastedTable } from "./pasted-table";

describe("readPastedTable", () => {
  it("is blank for empty text", () => {
    expect(readPastedTable("  ")).toEqual({ outcome: "blank" });
  });

  it("explains invalid JSON", () => {
    expect(readPastedTable("[{")).toMatchObject({ outcome: "invalid", message: expect.stringMatching(/^That is not valid JSON\./) });
  });

  it("gives the shown columns and flattened rows", () => {
    const table = readPastedTable(JSON.stringify([{ customer: { name: "Ada" }, price: 5, currency: "USD" }]));

    expect(table).toMatchObject({ outcome: "rows", rows: [{ "customer.name": "Ada", price: 5, currency: "USD" }] });
    expect(table.outcome === "rows" && table.columns.map((column) => column.key)).toEqual(["customer.name", "price"]);
  });

  it("rejects rows that have no fields", () => {
    expect(readPastedTable("[{}, {}]")).toMatchObject({ outcome: "invalid", message: expect.stringContaining("no fields") });
  });
});
