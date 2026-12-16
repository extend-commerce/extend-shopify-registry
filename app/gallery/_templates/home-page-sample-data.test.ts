import { describe, expect, it } from "vitest";

import { hasLiveHomeContent } from "@/registry/extend-shopify/blocks/home-page/home-page-model";
import { type ThemeBlockStatus } from "@/registry/extend-shopify/blocks/home-page/theme-extensions";
import { assertStepLimit } from "@/registry/extend-shopify/blocks/onboarding/setup-guide-model";

import { getHomePageScene } from "./home-page-sample-data";

function readBlockStatus(block: ThemeBlockStatus): "on" | "off" | "unavailable" {
  if (block.isOn) return "on";
  if (block.isUnavailable) return "unavailable";
  return "off";
}

describe("getHomePageScene", () => {
  it("is loading, with the page name and no metrics yet", () => {
    const scene = getHomePageScene("loading");

    expect(scene.isLoading).toBe(true);
    expect(scene.content.metrics).toEqual([]);
  });

  it("opens a fresh install on the guide, with empty metrics and no records yet", () => {
    const scene = getHomePageScene("fresh");

    expect(scene.guideStatus).toBe("active");
    expect(scene.completedStepIds).toEqual([]);
    expect(scene.content.metrics.map((metric) => metric.value)).toEqual(["0", "0", "0"]);
    expect(scene.content.recentRecords).toEqual([]);
    expect(scene.content.callout).toBeNull();
    expect(scene.content.attention).toBeNull();
  });

  it("shows metrics, one attention banner, recent records and the callout while the app is working", () => {
    const scene = getHomePageScene("working");

    expect(scene.completedStepIds).toHaveLength(2);
    expect(scene.content.metrics.every((metric) => !metric.hasFailed)).toBe(true);
    expect(scene.content.attention).not.toBeNull();
    expect(scene.content.callout).not.toBeNull();
    expect(scene.content.recentRecords.length).toBeGreaterThan(0);
    expect(scene.hasMetricsFailed).toBe(false);
  });

  it("drops the guide, the callout and the banner when everything dismissible is dismissed, and keeps live content", () => {
    const scene = getHomePageScene("dismissed");

    expect(scene.guideStatus).toBe("dismissed");
    expect(scene.content.callout).toBeNull();
    expect(scene.content.attention).toBeNull();
    expect(hasLiveHomeContent(scene.content)).toBe(true);
  });

  it("fails the metrics request and still shows the attention banner and the recent records", () => {
    const scene = getHomePageScene("metrics-failed");

    expect(scene.hasMetricsFailed).toBe(true);
    expect(scene.content.attention).not.toBeNull();
    expect(scene.content.recentRecords.length).toBeGreaterThan(0);
    expect(hasLiveHomeContent(scene.content)).toBe(true);
  });

  it("fails one metric and leaves the other loaded", () => {
    const scene = getHomePageScene("partial");
    const failed = scene.content.metrics.filter((metric) => metric.hasFailed);
    const loaded = scene.content.metrics.filter((metric) => !metric.hasFailed);

    expect(scene.hasMetricsFailed).toBe(false);
    expect(failed).toHaveLength(1);
    expect(loaded).toHaveLength(2);
    expect(loaded[0]?.value).toBe("12");
  });

  it("uses long labels, a large count and many records in the worst case, and keeps the guide within its limit", () => {
    const scene = getHomePageScene("worst-case");

    expect(scene.content.metrics[0]?.value).toBe("1,248,903");
    expect(scene.content.metrics[0]?.label.length).toBeGreaterThan(30);
    expect(scene.content.recentRecords.length).toBeGreaterThan(5);
    expect(scene.content.recentRecords[0]?.title.length).toBeGreaterThan(40);
    expect(() => assertStepLimit(scene.steps)).not.toThrow();
  });

  it("agrees with itself: the attention banner and the metric count the same price lists", () => {
    const scene = getHomePageScene("working");
    const withoutCustomers = scene.content.metrics.find((metric) => metric.id === "without-customers");

    expect(scene.content.attention?.heading).toBe(`${withoutCustomers?.value} price lists have no customers`);
  });

  it("includes a fall that is good and a fall that is bad, so the badge tone is not just the arrow", () => {
    const { metrics } = getHomePageScene("working").content;
    const tones = metrics.flatMap((metric) =>
      metric.trend ? [`${metric.trend.direction} is ${metric.goodDirection}`] : [],
    );

    expect(tones).toContain("down is down");
    expect(tones).toContain("down is up");
    expect(getHomePageScene("working").content.metricsPeriod).toBe("Last 7 days, compared with the 7 days before");
  });

  it("offers theme blocks that are on, off and unavailable", () => {
    const statuses = getHomePageScene("working").themeBlocks.map(readBlockStatus);

    expect(statuses).toEqual(["on", "off", "unavailable"]);
  });

  it("keeps the working guide to the four sample steps, inside the step limit", () => {
    const steps = getHomePageScene("working").steps;

    expect(steps).toHaveLength(4);
    expect(() => assertStepLimit(steps)).not.toThrow();
  });
});
