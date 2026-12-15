import { describe, expect, it } from "vitest";

import {
  canOfferLongerRange,
  emptyRangeHeading,
  formatRangeLabel,
  getRangeLengthInDays,
  parseCustomRangeValue,
  toCustomRangeValue,
  toRangeKey,
} from "./report-range";

describe("parseCustomRangeValue", () => {
  it("reads a complete inclusive range", () => {
    expect(parseCustomRangeValue("2026-03-01--2026-03-31")).toEqual({ start: "2026-03-01", end: "2026-03-31" });
  });

  it("puts the earlier day first when the picker returns them backwards", () => {
    expect(parseCustomRangeValue("2026-03-31--2026-03-01")).toEqual({ start: "2026-03-01", end: "2026-03-31" });
  });

  it("rejects a partial range and a day that does not exist", () => {
    expect(parseCustomRangeValue("2026-03-01--")).toBeNull();
    expect(parseCustomRangeValue("2026-02-31--2026-03-01")).toBeNull();
    expect(parseCustomRangeValue("")).toBeNull();
  });
});

describe("range labels", () => {
  it("names a preset by its length and a custom range by its days", () => {
    expect(formatRangeLabel({ preset: "30" })).toBe("Last 30 days");
    expect(formatRangeLabel({ preset: "custom", start: "2026-03-01", end: "2026-03-31" })).toBe("Mar 1, 2026 to Mar 31, 2026");
  });

  it("says there was no activity in an empty period, not that the shop has no price lists", () => {
    expect(emptyRangeHeading({ preset: "30" })).toBe("No price list activity in the last 30 days");
    expect(emptyRangeHeading({ preset: "custom", start: "2026-03-01", end: "2026-03-31" })).toBe(
      "No price list activity from Mar 1, 2026 to Mar 31, 2026",
    );
  });

  it("round-trips a custom range into the picker’s value and keys a preset by its days", () => {
    const range = { preset: "custom" as const, start: "2026-03-01", end: "2026-03-31" };

    expect(toCustomRangeValue(range)).toBe("2026-03-01--2026-03-31");
    expect(toCustomRangeValue({ preset: "7" })).toBe("");
    expect(toRangeKey({ preset: "90" })).toBe("90");
    expect(toRangeKey(range)).toBe("custom:2026-03-01:2026-03-31");
  });
});

describe("getRangeLengthInDays", () => {
  it("is the preset's days, and the inclusive days of a custom range", () => {
    expect(getRangeLengthInDays({ preset: "7" })).toBe(7);
    expect(getRangeLengthInDays({ preset: "custom", start: "2026-03-01", end: "2026-03-01" })).toBe(1);
    expect(getRangeLengthInDays({ preset: "custom", start: "2026-03-01", end: "2026-03-31" })).toBe(31);
  });

  it("counts across a daylight saving change as whole days", () => {
    expect(getRangeLengthInDays({ preset: "custom", start: "2026-03-01", end: "2026-04-01" })).toBe(32);
  });
});

describe("canOfferLongerRange", () => {
  it("offers the last 90 days only for a range shorter than 90 days", () => {
    expect(canOfferLongerRange({ preset: "7" })).toBe(true);
    expect(canOfferLongerRange({ preset: "30" })).toBe(true);
    expect(canOfferLongerRange({ preset: "custom", start: "2026-03-01", end: "2026-05-28" })).toBe(true);
  });

  it("does not offer it for the last 90 days, a range of exactly 90 days, or a longer custom range", () => {
    expect(canOfferLongerRange({ preset: "90" })).toBe(false);
    expect(canOfferLongerRange({ preset: "custom", start: "2026-03-01", end: "2026-05-29" })).toBe(false);
    expect(canOfferLongerRange({ preset: "custom", start: "2026-03-01", end: "2026-05-30" })).toBe(false);
    expect(canOfferLongerRange({ preset: "custom", start: "2026-01-01", end: "2026-12-31" })).toBe(false);
  });
});
