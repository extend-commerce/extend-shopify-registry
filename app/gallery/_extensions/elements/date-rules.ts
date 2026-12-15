export type DatePickerType = "single" | "multiple" | "range";

export interface DateConstraints {
  readonly allow: string;
  readonly disallow: string;
  readonly allowDays: string;
  readonly disallowDays: string;
}

interface DateSpan {
  readonly start: string | undefined;
  readonly end: string | undefined;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** A calendar date in `YYYY-MM-DD`, or `undefined` for text that is not one. 2021-02-31 and 2021-02-00 are not. */
export function readIsoDate(text: string): string | undefined {
  const match = ISO_DATE.exec(text.trim());
  if (!match) return undefined;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return undefined;
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** A month in `YYYY-MM`, or `undefined` for text that is not one. */
export function readMonth(text: string): string | undefined {
  const match = /^(\d{4})-(\d{2})$/.exec(text.trim());
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) return undefined;
  return `${match[1]}-${match[2]}`;
}

export function formatIsoDate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, number] = month.split("-").map(Number);
  const moved = new Date(Date.UTC(year, number - 1 + delta, 1));
  return `${pad(moved.getUTCFullYear(), 4)}-${pad(moved.getUTCMonth() + 1, 2)}`;
}

export function shiftDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const moved = new Date(Date.UTC(year, month - 1, day + days));
  return `${pad(moved.getUTCFullYear(), 4)}-${pad(moved.getUTCMonth() + 1, 2)}-${pad(moved.getUTCDate(), 2)}`;
}

export function readWeekday(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function fillBound(text: string, bound: "start" | "end"): string | undefined {
  const trimmed = text.trim();
  if (trimmed === "") return undefined;
  const year = /^(\d{4})$/.exec(trimmed);
  if (year) return bound === "start" ? `${year[1]}-01-01` : `${year[1]}-12-31`;
  const month = readMonth(trimmed);
  if (month) return bound === "start" ? `${month}-01` : `${month}-${pad(daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5))), 2)}`;
  return readIsoDate(trimmed);
}

function readSpan(item: string): DateSpan | undefined {
  const parts = item.split("--");
  if (parts.length === 1) {
    const start = fillBound(parts[0], "start");
    const end = fillBound(parts[0], "end");
    return start && end ? { start, end } : undefined;
  }
  if (parts.length !== 2) return undefined;
  return { start: fillBound(parts[0], "start"), end: fillBound(parts[1], "end") };
}

function readSpans(list: string): DateSpan[] {
  return list
    .split(",")
    .map((item) => readSpan(item))
    .filter((span): span is DateSpan => span !== undefined);
}

function isInSpan(isoDate: string, span: DateSpan): boolean {
  return (span.start === undefined || isoDate >= span.start) && (span.end === undefined || isoDate <= span.end);
}

function readWeekdays(list: string): Set<number> {
  const found = new Set<number>();
  for (const item of list.split(",")) {
    const name = item.trim().toLowerCase();
    const index = name === "" ? -1 : WEEKDAYS.findIndex((weekday) => weekday === name || (name.length >= 3 && weekday.startsWith(name)));
    if (index >= 0) found.add(index);
  }
  return found;
}

/**
 * Whether a date can be picked. `allow` narrows the dates, `disallow` takes some away, and the two day lists
 * narrow by weekday on top. An empty `allow` allows every date, and an empty `allowDays` every weekday.
 */
export function isDateAllowed(isoDate: string, { allow, disallow, allowDays, disallowDays }: DateConstraints): boolean {
  if (allow.trim() !== "" && !readSpans(allow).some((span) => isInSpan(isoDate, span))) return false;
  if (readSpans(disallow).some((span) => isInSpan(isoDate, span))) return false;
  const weekday = readWeekday(isoDate);
  if (allowDays.trim() !== "" && !readWeekdays(allowDays).has(weekday)) return false;
  return !readWeekdays(disallowDays).has(weekday);
}

/** The dates a value holds, in the order a type writes them: one date, a list of dates, or a start and an end. Invalid text holds none. */
export function readSelection(value: string, type: DatePickerType): string[] {
  const text = value.trim();
  if (text === "") return [];
  if (type === "single") {
    const date = readIsoDate(text);
    return date ? [date] : [];
  }
  if (type === "multiple") {
    const dates: string[] = [];
    for (const item of text.split(",")) {
      const date = readIsoDate(item);
      if (date === undefined) return [];
      dates.push(date);
    }
    return [...new Set(dates)].sort();
  }
  const [start, end, ...rest] = text.split("--").map((item) => readIsoDate(item));
  return start && end && rest.length === 0 && start <= end ? [start, end] : [];
}

export function writeSelection(dates: readonly string[], type: DatePickerType): string {
  if (type === "range") return dates.length === 2 ? `${dates[0]}--${dates[1]}` : "";
  return type === "single" ? (dates[0] ?? "") : [...dates].sort().join(",");
}

export interface SelectionChange {
  readonly dates: readonly string[];
  /** The start of a range that still needs its end, or `undefined` when nothing is waiting. */
  readonly pendingStart: string | undefined;
  /** False while a range is half chosen: `input` fires and `change` waits for the end date. */
  readonly isComplete: boolean;
}

/** What picking a day does. A single date replaces the choice, a multiple date toggles, and a range takes its start, then its end. */
export function pickDate(type: DatePickerType, dates: readonly string[], picked: string, pendingStart: string | undefined): SelectionChange {
  if (type === "single") return { dates: [picked], pendingStart: undefined, isComplete: true };
  if (type === "multiple") {
    const next = dates.includes(picked) ? dates.filter((date) => date !== picked) : [...dates, picked].sort();
    return { dates: next, pendingStart: undefined, isComplete: true };
  }
  if (pendingStart === undefined || picked < pendingStart) return { dates: [picked, picked], pendingStart: picked, isComplete: false };
  return { dates: [pendingStart, picked], pendingStart: undefined, isComplete: true };
}

/** The cells of one month, week by week from Sunday. A cell is a date, or `undefined` for a day of another month. */
export function buildMonthWeeks(month: string): (string | undefined)[][] {
  const [year, number] = month.split("-").map(Number);
  const leading = readWeekday(`${month}-01`);
  const cells: (string | undefined)[] = [
    ...Array.from({ length: leading }, () => undefined),
    ...Array.from({ length: daysInMonth(year, number) }, (_, index) => `${month}-${pad(index + 1, 2)}`),
  ];
  while (cells.length % 7 !== 0) cells.push(undefined);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
