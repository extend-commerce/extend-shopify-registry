import { describe, expect, it } from "vitest";

import { sumNumericColumn } from "@/registry/extend-shopify/blocks/report-page/breakdown";
import { describeMetricChange } from "@/registry/extend-shopify/blocks/report-page/metric-change";

import { getReportForRange, getReportPageScene } from "./report-page-sample-data";

describe("getReportPageScene", () => {
  it("opens on the last 30 days with numbers that match the breakdown", () => {
    const scene = getReportPageScene("data");
    const rows = scene.report?.rows ?? [];
    const customers = scene.report?.columns.find((column) => column.key === "customers");

    expect(scene.range).toEqual({ preset: "30" });
    expect(scene.isLoading).toBe(false);
    expect(customers && sumNumericColumn(rows, customers)).toBe(48);
  });

  it("keeps the previous report while the range is updating", () => {
    const scene = getReportPageScene("updating");

    expect(scene.isLoading).toBe(true);
    expect(scene.report?.rows).toHaveLength(12);
  });

  it("has nothing to show while loading, and nothing when the report failed", () => {
    expect(getReportPageScene("loading")).toMatchObject({ report: null, isLoading: true });
    expect(getReportPageScene("failed")).toMatchObject({ report: null, isLoading: false, hasFailed: true });
  });

  it("names an empty range and a breakdown that failed on its own", () => {
    expect(getReportPageScene("empty").report?.rows).toEqual([]);
    expect(getReportPageScene("breakdown-failed").report?.rows).toBeNull();
    expect(getReportPageScene("breakdown-failed").report?.metrics).toHaveLength(2);
  });

  it("stresses the layout in the worst case: a long name, a long header and a very large count", () => {
    const report = getReportPageScene("worst-case").report;
    const rows = report?.rows ?? [];

    expect(report?.columns[0]?.label.length).toBeGreaterThan(40);
    expect(rows.some((row) => String(row.name).length > 80)).toBe(true);
    expect(rows.length).toBeGreaterThan(20);
    expect(rows.some((row) => row.customers === 1_000_000)).toBe(true);
  });

  it("uses varied, realistic names in the worst case, not numbered copies", () => {
    const names = (getReportPageScene("worst-case").report?.rows ?? []).map((row) => String(row.name));

    expect(new Set(names).size).toBe(names.length);
    expect(names.filter((name) => /^Price list \d+$/.test(name))).toEqual([]);
  });

  it("has a metric with no previous value, a fall that is good and a rise that is bad in the worst case", () => {
    const metrics = getReportPageScene("worst-case").report?.metrics ?? [];
    const changes = metrics.map((metric) => ({ metric, change: describeMetricChange(metric) }));

    expect(changes.some(({ metric, change }) => metric.previousValue === undefined && change === null)).toBe(true);
    expect(changes.some(({ change }) => change?.icon === "arrow-down" && change.tone === "success")).toBe(true);
    expect(changes.some(({ change }) => change?.icon === "arrow-up" && change.tone === "critical")).toBe(true);
    expect(metrics.some((metric) => metric.value === 0 && metric.format === "rate")).toBe(false);
  });

  it("keeps the worst case totals equal to its metric cards", () => {
    const report = getReportPageScene("worst-case").report;
    const rows = report?.rows ?? [];
    const sum = (key: string) => {
      const column = report?.columns.find((candidate) => candidate.key === key);
      return column && sumNumericColumn(rows, column);
    };

    expect(report?.metrics.find((metric) => metric.id === "customers")?.value).toBe(sum("customers"));
    expect(report?.metrics.find((metric) => metric.id === "orders")?.value).toBe(sum("orders"));
    expect(report?.metrics.find((metric) => metric.id === "price-lists")?.value).toBe(rows.length);
  });
});

describe("getReportForRange", () => {
  it("returns a different customer total for the last 7 days than for the last 30", () => {
    expect(getReportForRange({ preset: "7" }).metrics.find((metric) => metric.id === "customers")?.value).toBe(9);
    expect(getReportForRange({ preset: "30" }).metrics.find((metric) => metric.id === "customers")?.value).toBe(48);
  });
});
