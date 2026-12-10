import { describe, expect, it } from "vitest";

import { applyQuery } from "@/registry/extend-shopify/blocks/list-page/list-page-query";
import { type ListPageConfig } from "@/registry/extend-shopify/blocks/list-page/list-page-types";

import { findNoMatchesQuery } from "./no-matches-query";
import { readPastedTable } from "./pasted-table";

const RESOURCE = { singular: "order", plural: "orders" };

function open(rows: unknown[]): { config: ListPageConfig; rows: Record<string, unknown>[] } {
  const table = readPastedTable(JSON.stringify(rows), RESOURCE);
  if (table.outcome !== "rows") throw new Error("Expected rows");
  return table;
}

describe("findNoMatchesQuery", () => {
  it("picks two filters that no row satisfies together", () => {
    const { config, rows } = open([
      { name: "A", status: "paid", currency: "USD" },
      { name: "B", status: "pending", currency: "CAD" },
    ]);

    const query = findNoMatchesQuery(config, rows);

    expect(query && applyQuery(rows, query, config)).toEqual([]);
    expect(Object.keys(query?.filters ?? {}).length).toBe(2);
  });

  it("falls back to a search nothing contains when the filters cannot exclude each other", () => {
    const { config, rows } = open([{ name: "A", status: "paid" }, { name: "B", status: "pending" }]);

    const query = findNoMatchesQuery(config, rows);

    expect(query && applyQuery(rows, query, config)).toEqual([]);
    expect(query?.search).not.toBe("");
  });

  it("returns null when the page has neither search nor filters", () => {
    const { config, rows } = open([{ a: 1 }, { a: 2 }]);

    expect(findNoMatchesQuery(config, rows)).toBeNull();
  });
});
