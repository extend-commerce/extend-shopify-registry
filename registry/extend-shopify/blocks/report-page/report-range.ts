import { formatDate, isIsoDate } from "../list-page/format-cell-value";

export const RANGE_PRESET_DAYS = ["7", "30", "90"] as const;

export type RangePresetDays = (typeof RANGE_PRESET_DAYS)[number];

/** A preset, or a custom inclusive start and end (`YYYY-MM-DD`). The page takes this as a prop so the app can keep it in the URL. */
export type ReportRange = { preset: RangePresetDays } | { preset: "custom"; start: string; end: string };

export const RANGE_OPTIONS: { value: RangePresetDays | "custom"; label: string }[] = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "custom", label: "Custom" },
];

const COMPLETE_RANGE = /^(\d{4}-\d{2}-\d{2})--(\d{4}-\d{2}-\d{2})$/;

export function isPresetDays(value: string): value is RangePresetDays {
  return RANGE_PRESET_DAYS.some((preset) => preset === value);
}

export function toRangeKey(range: ReportRange): string {
  if (range.preset === "custom") return `custom:${range.start}:${range.end}`;
  return range.preset;
}

export function formatRangeLabel(range: ReportRange): string {
  if (range.preset === "custom") return `${formatDate(range.start)} to ${formatDate(range.end)}`;
  return `Last ${range.preset} days`;
}

export function emptyRangeHeading(range: ReportRange): string {
  if (range.preset === "custom") return `No price lists from ${formatDate(range.start)} to ${formatDate(range.end)}`;
  return `No price lists in the last ${range.preset} days`;
}

/**
 * `s-date-picker` with `type="range"` commits `YYYY-MM-DD--YYYY-MM-DD`.
 * A partial value (`YYYY-MM-DD--`) is not a range yet. Days out of range are not either.
 */
export function parseCustomRangeValue(value: string): { start: string; end: string } | null {
  const match = COMPLETE_RANGE.exec(value);
  if (!match) return null;
  const [, first, second] = match;
  if (!isIsoDate(first) || !isIsoDate(second)) return null;
  return first <= second ? { start: first, end: second } : { start: second, end: first };
}

export function toCustomRangeValue(range: ReportRange): string {
  if (range.preset !== "custom") return "";
  return `${range.start}--${range.end}`;
}
