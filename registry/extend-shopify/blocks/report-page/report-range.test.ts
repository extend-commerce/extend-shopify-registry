import { describe, expect, it } from "vitest";

import { emptyRangeHeading, formatRangeLabel, parseCustomRangeValue, toCustomRangeValue, toRangeKey } from "./report-range";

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

  it("names the empty preset by the period, and the empty custom range by its days", () => {
    expect(emptyRangeHeading({ preset: "30" })).toBe("No price lists in the last 30 days");
    expect(emptyRangeHeading({ preset: "custom", start: "2026-03-01", end: "2026-03-31" })).toBe(
      "No price lists from Mar 1, 2026 to Mar 31, 2026",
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
