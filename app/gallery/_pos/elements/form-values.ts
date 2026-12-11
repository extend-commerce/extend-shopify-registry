export interface DateParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface TimeParts {
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

export type Meridiem = "AM" | "PM";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const WEEKDAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

export const FIRST_WHEEL_YEAR = 1900;
export const LAST_WHEEL_YEAR = 2100;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_VALUE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const HOURS_ON_A_CLOCK = 12;
const HOURS_IN_A_DAY = 24;
const MINUTES_IN_AN_HOUR = 60;
const DAYS_IN_A_WEEK = 7;

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

export function countDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Reads `YYYY-MM-DD`. A date that does not exist, such as 2021-02-31, is not a date. */
export function parseIsoDate(text: string): DateParts | null {
  const match = ISO_DATE.exec(text.trim());
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  if (month < 1 || month > MONTH_NAMES.length || day < 1 || day > countDaysInMonth(year, month)) return null;
  return { year, month, day };
}

export function formatIsoDate({ year, month, day }: DateParts): string {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** `October 8, 2025`, the way Shopify's date field shows a value. */
export function formatLongDate({ year, month, day }: DateParts): string {
  return `${MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

/** Moves a date by whole months and keeps the day when the new month is long enough, else uses its last day. */
export function addMonths({ year, month, day }: DateParts, delta: number): DateParts {
  const monthIndex = year * MONTH_NAMES.length + (month - 1) + delta;
  const newYear = Math.floor(monthIndex / MONTH_NAMES.length);
  const newMonth = (monthIndex % MONTH_NAMES.length) + 1;
  return { year: newYear, month: newMonth, day: Math.min(day, countDaysInMonth(newYear, newMonth)) };
}

/** Weeks of a month, Sunday first. A day outside the month is `null`. */
export function buildMonthWeeks(year: number, month: number): (number | null)[][] {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const cells: (number | null)[] = [
    ...Array.from<null>({ length: firstWeekday }).fill(null),
    ...Array.from({ length: countDaysInMonth(year, month) }, (_, index) => index + 1),
  ];
  const weekCount = Math.ceil(cells.length / DAYS_IN_A_WEEK);
  return Array.from({ length: weekCount }, (_, week) => {
    const days = cells.slice(week * DAYS_IN_A_WEEK, (week + 1) * DAYS_IN_A_WEEK);
    return [...days, ...Array.from<null>({ length: DAYS_IN_A_WEEK - days.length }).fill(null)];
  });
}

/** Reads `HH:mm:ss`, and also the shorter `H:mm` and `HH:mm` that Shopify's own examples write. */
export function parseTimeValue(text: string): TimeParts | null {
  const match = TIME_VALUE.exec(text.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] === undefined ? 0 : Number(match[3]);
  if (hour >= HOURS_IN_A_DAY || minute >= MINUTES_IN_AN_HOUR || second >= MINUTES_IN_AN_HOUR) return null;
  return { hour, minute, second };
}

/** `HH:mm:ss`, the format the types say a time value has. */
export function formatTimeValue({ hour, minute, second }: TimeParts): string {
  return `${pad(hour, 2)}:${pad(minute, 2)}:${pad(second, 2)}`;
}

export function readMeridiem(hour: number): Meridiem {
  return hour < HOURS_ON_A_CLOCK ? "AM" : "PM";
}

/** The hour as a 12-hour clock shows it: 1 to 12, with midnight as 12. */
export function readClockHour(hour: number): number {
  return hour % HOURS_ON_A_CLOCK === 0 ? HOURS_ON_A_CLOCK : hour % HOURS_ON_A_CLOCK;
}

export function readTwentyFourHour(clockHour: number, meridiem: Meridiem): number {
  const hourInHalfDay = clockHour % HOURS_ON_A_CLOCK;
  return meridiem === "PM" ? hourInHalfDay + HOURS_ON_A_CLOCK : hourInHalfDay;
}

/** `11:42 AM`, the way Shopify's time field shows a value. */
export function formatClockTime({ hour, minute }: TimeParts): string {
  return `${readClockHour(hour)}:${pad(minute, 2)} ${readMeridiem(hour)}`;
}

/** Keeps what a number field accepts: an optional leading minus, digits and, when allowed, one decimal point. */
export function sanitizeNumberText(text: string, { allowDecimal }: { readonly allowDecimal: boolean }): string {
  const isNegative = text.trimStart().startsWith("-");
  let hasPoint = false;
  const kept = [...text].filter((character) => {
    if (/\d/.test(character)) return true;
    if (character !== "." || !allowDecimal || hasPoint) return false;
    hasPoint = true;
    return true;
  });
  return `${isNegative ? "-" : ""}${kept.join("")}`;
}

export function clampNumber(value: number, { min, max }: { readonly min?: number; readonly max?: number }): number {
  const atLeastMin = min === undefined ? value : Math.max(value, min);
  return max === undefined ? atLeastMin : Math.min(atLeastMin, max);
}
