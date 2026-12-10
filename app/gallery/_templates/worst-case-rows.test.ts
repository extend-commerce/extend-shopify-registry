import { describe, expect, it } from "vitest";

import { inferColumns } from "@/lib/polish/fill-table/infer-columns";

import { applyWorstCase } from "./worst-case-rows";

const rows = [
  { name: "A", total: 1, status: "active" },
  { name: "B", total: 2, status: "draft" },
  { name: "C", total: 3, status: "active" },
];
const columns = inferColumns(rows);

describe("applyWorstCase", () => {
  it("makes text values long and leaves numbers and statuses alone", () => {
    const result = applyWorstCase("long-values", rows, columns);

    expect(String(result[0].name).length).toBeGreaterThan(100);
    expect(result.map((row) => row.total)).toEqual([1, 2, 3]);
    expect(result.map((row) => row.status)).toEqual(["active", "draft", "active"]);
  });

  it("empties about half the cells, in all three ways data is empty, and keeps the first cell", () => {
    const wide = Array.from({ length: 4 }, (_, index) => ({ a: `a${index}`, b: `b${index}`, c: `c${index}` }));

    const result = applyWorstCase("empty-values", wide, inferColumns(wide));

    expect(result[0].a).toBe("a0");
    expect(result[0].b).toBe("");
    expect(result[2].b).toBeNull();
    expect("c" in result[3]).toBe(false);
    expect(result[2].a).toBe("a2");
  });

  it("keeps only the first row for one row", () => {
    expect(applyWorstCase("one-row", rows, columns)).toEqual([rows[0]]);
  });

  it("repeats the rows to exactly 1,000", () => {
    const result = applyWorstCase("many-rows", rows, columns);

    expect(result).toHaveLength(1000);
    expect(result[3]).toEqual(rows[0]);
  });

  it("does not change the rows it is given", () => {
    const copy = structuredClone(rows);

    applyWorstCase("empty-values", rows, columns);
    applyWorstCase("long-values", rows, columns);

    expect(rows).toEqual(copy);
  });
});
