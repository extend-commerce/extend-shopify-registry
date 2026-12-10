import { splitWords } from "@/registry/extend-shopify/blocks/list-page-table/format-cell-value";
import { type BadgeTone } from "@/registry/extend-shopify/blocks/list-page-table/table-columns";

/**
 * A column is status-like when every value is a short string of one or two words (TAB-12) and either
 * - the last word of its key is status, state or stage and it has at most MAXIMUM_NAMED_STATUS_VALUES values, or
 * - it has two to MAXIMUM_REPEATED_STATUS_VALUES different values and each appears on average twice or more.
 * The second case catches status fields with other names. A column of names that repeat can look the same,
 * so the agent can override the format.
 */
const MAXIMUM_STATUS_LENGTH = 24;
const MAXIMUM_STATUS_WORDS = 2;
const MAXIMUM_NAMED_STATUS_VALUES = 12;
const MAXIMUM_REPEATED_STATUS_VALUES = 6;
const MINIMUM_REPEATS = 2;
const STATUS_KEY_WORDS = new Set(["status", "state", "stage"]);

// Only tones that are obvious. Everything else is neutral, which is also how the admin shows most statuses.
const TONES_BY_STATUS = new Map<string, BadgeTone>(Object.entries({
  active: "success",
  paid: "success",
  fulfilled: "success",
  completed: "success",
  complete: "success",
  approved: "success",
  enabled: "success",
  published: "success",
  delivered: "success",
  succeeded: "success",
  resolved: "success",
  scheduled: "info",
  processing: "info",
  "in progress": "info",
  pending: "warning",
  "partially paid": "warning",
  "partially fulfilled": "warning",
  "on hold": "warning",
  failed: "critical",
  error: "critical",
  declined: "critical",
  rejected: "critical",
  overdue: "critical",
} satisfies Record<string, BadgeTone>));

function isShortStatusText(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAXIMUM_STATUS_LENGTH &&
    splitWords(value).length <= MAXIMUM_STATUS_WORDS
  );
}

export function isStatusColumn(key: string, nonEmptyValues: readonly unknown[]): boolean {
  if (nonEmptyValues.length === 0 || !nonEmptyValues.every(isShortStatusText)) return false;
  const distinctCount = new Set(nonEmptyValues).size;
  const lastWord = splitWords(key).at(-1) ?? "";
  if (STATUS_KEY_WORDS.has(lastWord)) return distinctCount <= MAXIMUM_NAMED_STATUS_VALUES;
  return (
    distinctCount >= 2 &&
    distinctCount <= MAXIMUM_REPEATED_STATUS_VALUES &&
    nonEmptyValues.length >= distinctCount * MINIMUM_REPEATS
  );
}

/** A tone for every different value, so the agent sees all of them and can change one. */
export function getStatusTones(values: readonly unknown[]): Record<string, BadgeTone> {
  const tones = new Map<string, BadgeTone>();
  for (const value of values) {
    if (typeof value !== "string" || tones.has(value)) continue;
    tones.set(value, TONES_BY_STATUS.get(splitWords(value).join(" ")) ?? "neutral");
  }
  // fromEntries defines own properties, so a value like "__proto__" stays plain data.
  return Object.fromEntries(tones);
}
