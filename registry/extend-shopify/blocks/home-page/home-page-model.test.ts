import { describe, expect, it } from "vitest";

import {
  describeMetricsLabel,
  describeMetricsPeriod,
  describeTrendTone,
  hasLiveHomeContent,
  type Attention,
  type HomeMetric,
  type HomePageContent,
} from "./home-page-model";

const ATTENTION: Attention = {
  heading: "3 price lists have no customers",
  body: "Add customers so those lists apply",
  actionLabel: "Review price lists",
  actionHref: "#price-lists",
};

const LIVE: HomePageContent = {
  metricsPeriod: "Last 7 days, compared with the 7 days before",
  metrics: [
    { id: "price-lists", label: "Price lists", value: "12", href: "#price-lists", goodDirection: "up", trend: null, hasFailed: false },
  ],
  recentRecords: [{ id: "1", title: "Standard wholesale", detail: "Updated Dec 8, 2026", href: "#standard-wholesale" }],
  attention: null,
  callout: null,
};

describe("describeTrendTone", () => {
  it("is success when the metric moved the way that is good", () => {
    expect(describeTrendTone("up", "up")).toBe("success");
    expect(describeTrendTone("down", "down")).toBe("success");
  });

  it("is critical when the metric moved the way that is bad", () => {
    expect(describeTrendTone("down", "up")).toBe("critical");
    expect(describeTrendTone("up", "down")).toBe("critical");
  });
});

const PERIOD = "Last 7 days, compared with the 7 days before";

function metric(overrides: Partial<HomeMetric>): HomeMetric {
  return {
    id: "price-lists",
    label: "Price lists",
    value: "12",
    href: "#price-lists",
    goodDirection: "up",
    trend: null,
    hasFailed: false,
    ...overrides,
  };
}

describe("describeMetricsPeriod", () => {
  it("names the period once when a metric shows a trend", () => {
    const metrics = [metric({ trend: { direction: "up", label: "4%" } }), metric({ id: "customers" })];

    expect(describeMetricsPeriod(metrics, PERIOD)).toBe(PERIOD);
  });

  it("names no period when no loaded metric shows a trend", () => {
    const metrics = [metric({}), metric({ id: "customers", hasFailed: true, trend: { direction: "up", label: "4%" } })];

    expect(describeMetricsPeriod(metrics, PERIOD)).toBeNull();
  });
});

describe("describeMetricsLabel", () => {
  it("says the same period the page shows", () => {
    expect(describeMetricsLabel(PERIOD)).toBe(`Price list metrics. ${PERIOD}`);
  });

  it("names only the metrics when there is no period to show", () => {
    expect(describeMetricsLabel(null)).toBe("Price list metrics");
  });
});

describe("hasLiveHomeContent", () => {
  it("is live when a metric loaded, even with no recent records", () => {
    expect(hasLiveHomeContent({ ...LIVE, recentRecords: [] })).toBe(true);
  });

  it("is live from recent records when every metric failed", () => {
    const metrics = LIVE.metrics.map((metric) => ({ ...metric, hasFailed: true }));

    expect(hasLiveHomeContent({ ...LIVE, metrics })).toBe(true);
  });

  it("is not live when nothing loaded and there is no recent record", () => {
    expect(hasLiveHomeContent({ ...LIVE, metrics: [], recentRecords: [] })).toBe(false);
  });
});
