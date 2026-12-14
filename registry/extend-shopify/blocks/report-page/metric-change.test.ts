import { describe, expect, it } from "vitest";

import { describeMetricChange, formatMetricValue, type ReportMetric } from "./metric-change";

function metric(overrides: Partial<ReportMetric> = {}): ReportMetric {
  return {
    id: "price-lists",
    label: "Price lists",
    value: 12,
    format: "count",
    previousValue: 12 / 1.04,
    goodDirection: "up",
    ...overrides,
  };
}

describe("describeMetricChange", () => {
  it("draws no badge when the previous period has no value", () => {
    expect(describeMetricChange(metric({ previousValue: undefined }))).toBeNull();
  });

  it("draws no badge when the previous value is zero and this period is not, and never says infinite", () => {
    const change = describeMetricChange(metric({ previousValue: 0, value: 5 }));

    expect(change).toBeNull();
    expect(JSON.stringify(change)).not.toContain("Infinity");
    expect(JSON.stringify(change)).not.toContain("∞");
  });

  it("shows 0% with no arrow when both periods are zero", () => {
    expect(describeMetricChange(metric({ previousValue: 0, value: 0 }))).toEqual({ text: "0%", tone: "neutral" });
  });

  it("shows 0% when the rounded change is zero", () => {
    expect(describeMetricChange(metric({ value: 100, previousValue: 100 }))).toEqual({ text: "0%", tone: "neutral" });
  });

  it("treats an increase as good only when the metric says up is good", () => {
    expect(describeMetricChange(metric())).toEqual({ text: "4%", tone: "success", icon: "arrow-up" });
    expect(describeMetricChange(metric({ goodDirection: "down" }))).toEqual({ text: "4%", tone: "critical", icon: "arrow-up" });
  });

  it("treats a decrease as good when the metric says down is good", () => {
    const change = describeMetricChange(metric({ value: 48, previousValue: 50, goodDirection: "down" }));

    expect(change).toEqual({ text: "4%", tone: "success", icon: "arrow-down" });
  });

  it("marks a decrease as critical when up is the good direction", () => {
    const change = describeMetricChange(metric({ value: 48, previousValue: 50, goodDirection: "up" }));

    expect(change).toEqual({ text: "4%", tone: "critical", icon: "arrow-down" });
  });
});

describe("formatMetricValue", () => {
  it("prints a count with separators and a rate with a percent sign", () => {
    expect(formatMetricValue(metric({ value: 1250000 }))).toBe("1,250,000");
    expect(formatMetricValue(metric({ value: 0, format: "rate" }))).toBe("0%");
  });
});
