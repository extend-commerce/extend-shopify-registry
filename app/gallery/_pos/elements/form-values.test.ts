import { describe, expect, it } from "vitest";

import {
  addMonths,
  buildMonthWeeks,
  clampNumber,
  countDaysInMonth,
  formatClockTime,
  formatIsoDate,
  formatLongDate,
  formatTimeValue,
  parseIsoDate,
  parseTimeValue,
  readClockHour,
  readMeridiem,
  readTwentyFourHour,
  sanitizeNumberText,
} from "./form-values";

describe("parseIsoDate", () => {
  it("reads a real date", () => {
    expect(parseIsoDate("2025-10-08")).toEqual({ year: 2025, month: 10, day: 8 });
  });

  it("rejects a date that does not exist, a wrong format and empty text", () => {
    expect(["2021-02-31", "2021-02-00", "2021-13-01", "2025-1-8", "October 8, 2025", ""].map(parseIsoDate)).toEqual([null, null, null, null, null, null]);
  });

  it("accepts the 29th of February only in a leap year", () => {
    expect(parseIsoDate("2024-02-29")).not.toBeNull();
    expect(parseIsoDate("2025-02-29")).toBeNull();
  });
});

describe("formatIsoDate and formatLongDate", () => {
  it("writes the value format with leading zeros and the shown format with the month name", () => {
    const date = { year: 2025, month: 10, day: 8 };
    expect(formatIsoDate({ year: 2025, month: 3, day: 4 })).toBe("2025-03-04");
    expect(formatLongDate(date)).toBe("October 8, 2025");
  });
});

describe("addMonths", () => {
  it("moves across a year end in both directions", () => {
    expect(addMonths({ year: 2025, month: 12, day: 15 }, 1)).toEqual({ year: 2026, month: 1, day: 15 });
    expect(addMonths({ year: 2025, month: 1, day: 15 }, -1)).toEqual({ year: 2024, month: 12, day: 15 });
  });

  it("uses the last day of a shorter month", () => {
    expect(addMonths({ year: 2025, month: 1, day: 31 }, 1)).toEqual({ year: 2025, month: 2, day: 28 });
  });
});

describe("buildMonthWeeks", () => {
  it("starts October 2025 on Wednesday and pads the last week with empty days", () => {
    const weeks = buildMonthWeeks(2025, 10);
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, null, null, 1, 2, 3, 4]);
    expect(weeks[4]).toEqual([26, 27, 28, 29, 30, 31, null]);
  });

  it("needs six weeks when a month of 31 days starts on Friday", () => {
    expect(buildMonthWeeks(2025, 8)).toHaveLength(6);
  });

  it("counts the days of every month, including February in a leap year", () => {
    expect([countDaysInMonth(2025, 2), countDaysInMonth(2024, 2), countDaysInMonth(2025, 4)]).toEqual([28, 29, 30]);
  });
});

describe("times", () => {
  it("reads the documented format and the shorter ones in Shopify's examples", () => {
    expect(parseTimeValue("14:03:30")).toEqual({ hour: 14, minute: 3, second: 30 });
    expect(parseTimeValue("9:41")).toEqual({ hour: 9, minute: 41, second: 0 });
    expect(parseTimeValue("11:42")).toEqual({ hour: 11, minute: 42, second: 0 });
  });

  it("rejects times that do not exist", () => {
    expect(["24:00", "12:60", "12:00:60", "noon", ""].map(parseTimeValue)).toEqual([null, null, null, null, null]);
  });

  it("writes the value format with leading zeros", () => {
    expect(formatTimeValue({ hour: 9, minute: 5, second: 0 })).toBe("09:05:00");
  });

  it("shows a 12-hour clock with midnight and noon as 12", () => {
    expect(formatClockTime({ hour: 11, minute: 42, second: 0 })).toBe("11:42 AM");
    expect(formatClockTime({ hour: 0, minute: 5, second: 0 })).toBe("12:05 AM");
    expect(formatClockTime({ hour: 12, minute: 0, second: 0 })).toBe("12:00 PM");
    expect(formatClockTime({ hour: 23, minute: 59, second: 0 })).toBe("11:59 PM");
  });

  it("converts between the clock and 24 hours both ways", () => {
    for (let hour = 0; hour < 24; hour += 1) {
      expect(readTwentyFourHour(readClockHour(hour), readMeridiem(hour))).toBe(hour);
    }
  });
});

describe("sanitizeNumberText", () => {
  it("keeps digits, a leading minus and one decimal point", () => {
    expect(sanitizeNumberText("-12.5abc.6", { allowDecimal: true })).toBe("-12.56");
    expect(sanitizeNumberText("1-2", { allowDecimal: true })).toBe("12");
  });

  it("drops the decimal point when only whole numbers are allowed", () => {
    expect(sanitizeNumberText("12.5", { allowDecimal: false })).toBe("125");
  });

  it("returns an empty string for text with no digits", () => {
    expect(sanitizeNumberText("abc", { allowDecimal: true })).toBe("");
  });
});

describe("clampNumber", () => {
  it("applies the bounds that are set", () => {
    expect([clampNumber(5, { min: 1, max: 3 }), clampNumber(-5, { min: 1 }), clampNumber(50, { max: 10 }), clampNumber(7, {})]).toEqual([3, 1, 10, 7]);
  });
});
