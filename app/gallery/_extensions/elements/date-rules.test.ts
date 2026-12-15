import { describe, expect, it } from "vitest";

import { buildMonthWeeks, isDateAllowed, pickDate, readIsoDate, readSelection, shiftDate, shiftMonth, writeSelection } from "./date-rules";

const NONE = { allow: "", disallow: "", allowDays: "", disallowDays: "" };

describe("reading a date", () => {
  it("accepts a real date and refuses one that does not exist", () => {
    expect(readIsoDate("2024-02-29")).toBe("2024-02-29");
    expect(readIsoDate("2021-02-31")).toBeUndefined();
    expect(readIsoDate("2021-02-00")).toBeUndefined();
    expect(readIsoDate("10/01/2025")).toBeUndefined();
  });

  it("moves by month and by day across a year end", () => {
    expect(shiftMonth("2025-12", 1)).toBe("2026-01");
    expect(shiftMonth("2025-01", -1)).toBe("2024-12");
    expect(shiftDate("2025-12-31", 1)).toBe("2026-01-01");
    expect(shiftDate("2025-03-01", -1)).toBe("2025-02-28");
  });
});

describe("which dates can be picked", () => {
  it("allows every date when nothing is set", () => {
    expect(isDateAllowed("2025-10-01", NONE)).toBe(true);
  });

  it("limits to single dates, months, years and open ranges", () => {
    const allow = "2024-05-09, 2024-05-11";
    expect(isDateAllowed("2024-05-09", { ...NONE, allow })).toBe(true);
    expect(isDateAllowed("2024-05-10", { ...NONE, allow })).toBe(false);
    expect(isDateAllowed("2024-02-15", { ...NONE, allow: "2024-02--2025" })).toBe(true);
    expect(isDateAllowed("2025-12-31", { ...NONE, allow: "2024-02--2025" })).toBe(true);
    expect(isDateAllowed("2026-01-01", { ...NONE, allow: "2024-02--2025" })).toBe(false);
    expect(isDateAllowed("2024-01-31", { ...NONE, allow: "2024-02--" })).toBe(false);
    expect(isDateAllowed("2030-01-01", { ...NONE, allow: "2024-02--" })).toBe(true);
  });

  it("takes dates away with disallow, including everything before a month", () => {
    expect(isDateAllowed("2024-01-31", { ...NONE, disallow: "--2024-02" })).toBe(false);
    expect(isDateAllowed("2024-02-01", { ...NONE, disallow: "--2024-02" })).toBe(false);
    expect(isDateAllowed("2024-03-01", { ...NONE, disallow: "--2024-02" })).toBe(true);
  });

  it("narrows by weekday on top of the dates", () => {
    expect(isDateAllowed("2025-10-04", { ...NONE, allowDays: "saturday, sunday" })).toBe(true);
    expect(isDateAllowed("2025-10-06", { ...NONE, allowDays: "saturday, sunday" })).toBe(false);
    expect(isDateAllowed("2025-10-04", { ...NONE, disallowDays: "saturday" })).toBe(false);
    expect(isDateAllowed("2025-10-04", { ...NONE, allow: "2025-10", allowDays: "mon, wed, fri" })).toBe(false);
  });
});

describe("a selection", () => {
  it("reads and writes each type", () => {
    expect(readSelection("2025-10-03", "single")).toEqual(["2025-10-03"]);
    expect(readSelection("2025-10-05,2025-10-03", "multiple")).toEqual(["2025-10-03", "2025-10-05"]);
    expect(readSelection("2025-10-03--2025-10-07", "range")).toEqual(["2025-10-03", "2025-10-07"]);
    expect(writeSelection(["2025-10-03", "2025-10-07"], "range")).toBe("2025-10-03--2025-10-07");
    expect(writeSelection(["2025-10-05", "2025-10-03"], "multiple")).toBe("2025-10-03,2025-10-05");
  });

  it("selects nothing for an invalid value", () => {
    expect(readSelection("2025-13-01", "single")).toEqual([]);
    expect(readSelection("2025-10-07--2025-10-03", "range")).toEqual([]);
    expect(readSelection("2025-10-03,nope", "multiple")).toEqual([]);
  });

  it("replaces a single date, toggles a multiple date, and completes a range on its second pick", () => {
    expect(pickDate("single", ["2025-10-03"], "2025-10-04", undefined).dates).toEqual(["2025-10-04"]);
    expect(pickDate("multiple", ["2025-10-03"], "2025-10-04", undefined).dates).toEqual(["2025-10-03", "2025-10-04"]);
    expect(pickDate("multiple", ["2025-10-03", "2025-10-04"], "2025-10-03", undefined).dates).toEqual(["2025-10-04"]);
    const first = pickDate("range", [], "2025-10-03", undefined);
    expect(first).toEqual({ dates: ["2025-10-03", "2025-10-03"], pendingStart: "2025-10-03", isComplete: false });
    expect(pickDate("range", first.dates, "2025-10-07", first.pendingStart)).toEqual({ dates: ["2025-10-03", "2025-10-07"], pendingStart: undefined, isComplete: true });
    expect(pickDate("range", first.dates, "2025-10-01", first.pendingStart).pendingStart).toBe("2025-10-01");
  });
});

describe("a month", () => {
  it("starts on the right weekday and pads to whole weeks", () => {
    const weeks = buildMonthWeeks("2025-10");
    expect(weeks[0]).toEqual([undefined, undefined, undefined, "2025-10-01", "2025-10-02", "2025-10-03", "2025-10-04"]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
  });
});
