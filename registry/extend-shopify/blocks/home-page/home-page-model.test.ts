import { describe, expect, it } from "vitest";

import { hasLiveHomeContent, selectHomeBanner, type Attention, type HomePageContent } from "./home-page-model";

const ATTENTION: Attention = {
  heading: "3 price lists have no customers",
  body: "Add customers so those lists apply",
  actionLabel: "Review price lists",
  actionHref: "#price-lists",
};

const LIVE: HomePageContent = {
  metrics: [
    { id: "price-lists", label: "Price lists", value: "12", href: "#price-lists", trend: null, hasFailed: false },
  ],
  recentRecords: [{ id: "1", title: "Standard wholesale", detail: "Updated Dec 8, 2026", href: "#standard-wholesale" }],
  attention: null,
  callout: null,
};

describe("selectHomeBanner", () => {
  it("shows the attention banner when the metrics loaded", () => {
    expect(selectHomeBanner(false, ATTENTION)).toEqual({ kind: "attention", attention: ATTENTION });
  });

  it("shows no banner when nothing needs attention and the metrics loaded", () => {
    expect(selectHomeBanner(false, null)).toBeNull();
  });

  it("replaces the attention banner when the metrics request failed, so the page has one banner", () => {
    expect(selectHomeBanner(true, ATTENTION)).toEqual({ kind: "metrics-failed" });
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
