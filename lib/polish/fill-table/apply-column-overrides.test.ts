import { describe, expect, it } from "vitest";

import { applyColumnOverrides } from "./apply-column-overrides";
import { inferColumns } from "./infer-columns";

const rows = [
  { name: "A", state: "active", price: 10, currency: "USD", note: "x" },
  { name: "B", state: "draft", price: 12, currency: "USD", note: "y" },
];

describe("applyColumnOverrides", () => {
  const inferred = inferColumns(rows);

  it("changes a label", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "name", label: "Price list" }], rows);

    expect(columns.find((column) => column.key === "name")?.label).toBe("Price list");
  });

  it("hides and shows columns", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "note", isHidden: true }, { key: "currency", isHidden: false }], rows);

    expect(columns.filter((column) => column.isHidden).map((column) => column.key)).toEqual(["note"]);
  });

  it("changes a format, and aligns the column to match", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "name", format: "number" }], rows);

    expect(columns.find((column) => column.key === "name")).toMatchObject({ format: "number", alignment: "end" });
  });

  it("gives a column the tones of its values when it becomes a status", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "name", format: "status" }], [{ name: "active" }, { name: "failed" }]);

    expect(columns.find((column) => column.key === "name")?.statusTones).toEqual({ active: "success", failed: "critical" });
  });

  it("drops the currency key when money becomes a plain number", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "price", format: "number" }], rows);

    expect(columns.find((column) => column.key === "price")?.currencyKey).toBeUndefined();
  });

  it("shows the currency column again when its amount stops being money", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "price", format: "text" }], rows);

    expect(columns.find((column) => column.key === "currency")?.isHidden).toBe(false);
  });

  it("keeps the currency column hidden when another amount still uses it", () => {
    const twoAmounts = [{ price: 10, compare_price: 12, currency: "USD" }, { price: 11, compare_price: 13, currency: "USD" }];

    const columns = applyColumnOverrides(inferColumns(twoAmounts), [{ key: "price", format: "text" }], twoAmounts);

    expect(columns.find((column) => column.key === "currency")?.isHidden).toBe(true);
  });

  it("keeps a currency column hidden when the override says so", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "price", format: "text" }, { key: "currency", isHidden: true }], rows);

    expect(columns.find((column) => column.key === "currency")?.isHidden).toBe(true);
  });

  it("leaves columns without an override as they were", () => {
    const columns = applyColumnOverrides(inferred, [{ key: "name", label: "X" }], rows);

    expect(columns.find((column) => column.key === "state")).toEqual(inferred.find((column) => column.key === "state"));
  });

  it("throws, naming the columns, when an override matches no column", () => {
    expect(() => applyColumnOverrides(inferred, [{ key: "nam", label: "X" }], rows)).toThrow(
      'The columns override names "nam", which is not a column. The columns are: name, state, price, currency, note.',
    );
  });
});
