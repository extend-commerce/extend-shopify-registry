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

  it("stresses the layout in the worst case: a long name, a long header, a rate of 0 and a very large count", () => {
    const report = getReportPageScene("worst-case").report;
    const rows = report?.rows ?? [];
    const customers = report?.columns.find((column) => column.key === "customers");
    const share = report?.metrics.find((metric) => metric.id === "share");

    expect(report?.columns[0]?.label.length).toBeGreaterThan(40);
    expect(rows.some((row) => String(row.name).length > 80)).toBe(true);
    expect(rows.length).toBeGreaterThan(20);
    expect(share?.value).toBe(0);
    expect(describeMetricChange(share ?? { id: "share", label: "Share of orders", value: 0, format: "rate", goodDirection: "down" })).toBeNull();
    expect(customers && sumNumericColumn(rows, customers)).toBe(report?.metrics.find((metric) => metric.id === "customers")?.value);
  });
});

describe("getReportForRange", () => {
  it("returns a different customer total for the last 7 days than for the last 30", () => {
    expect(getReportForRange({ preset: "7" }).metrics.find((metric) => metric.id === "customers")?.value).toBe(9);
    expect(getReportForRange({ preset: "30" }).metrics.find((metric) => metric.id === "customers")?.value).toBe(48);
  });
});
