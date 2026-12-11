import {
  isCurrencyCode,
  isDecimalString,
  isEmptyValue,
  isMoneyValue,
  isPlainObject,
  readCellValue,
  type TableColumn,
  type TableRow,
} from "./table-columns";

export const NOT_SET = "Not set";

const ACRONYMS: Record<string, string> = { id: "ID", sku: "SKU", url: "URL" };

const DATE_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function getDateFormatter(timeZone: string | undefined): Intl.DateTimeFormat {
  const cacheKey = timeZone ?? "";
  const cached = dateFormatters.get(cacheKey);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone });
  dateFormatters.set(cacheKey, formatter);
  return formatter;
}

const numberFormatter = new Intl.NumberFormat("en-US");
const plainAmountFormatter = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currencyFormatters = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(currencyCode: string): Intl.NumberFormat {
  const cached = currencyFormatters.get(currencyCode);
  if (cached) return cached;
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    currencyDisplay: "narrowSymbol",
  });
  currencyFormatters.set(currencyCode, formatter);
  return formatter;
}

/** Splits camelCase, snake_case, kebab-case and dotted text into lowercase words. */
export function splitWords(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[\s._-]+/)
    .filter((word) => word !== "")
    .map((word) => word.toLowerCase());
}

/** "created_at" becomes "Created at". Only the first word and known acronyms are capitalised. */
export function toSentenceCase(text: string): string {
  return splitWords(text)
    .map((word, index) => ACRONYMS[word] ?? (index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(" ");
}

/** An ISO 8601 date or date-time that is a real day, like 2024-12-11 or 2024-12-11T10:30:00Z. 2024-02-31 is not. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts = DATE_PATTERN.exec(value);
  if (!parts || Number.isNaN(Date.parse(value))) return false;
  const [year, month, day, hour, minute, second] = parts.slice(1).map((part) => (part === undefined ? 0 : Number(part)));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth && hour <= 23 && minute <= 59 && second <= 59;
}

/**
 * A date without a time is a calendar day, so it shows as that day everywhere.
 * A date-time is an instant, so it shows on the day it falls in the viewer's time zone.
 * `timeZone` is for tests and for apps that show a store's time zone. Leave it out to use the viewer's.
 */
export function formatDate(value: unknown, timeZone?: string): string {
  if (typeof value !== "string") return formatText(value);
  if (!isIsoDate(value)) return value;
  const isDateOnly = DATE_ONLY_PATTERN.test(value);
  return getDateFormatter(isDateOnly ? "UTC" : timeZone).format(new Date(value));
}

function toAmount(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return isDecimalString(value) ? Number(value) : undefined;
}

/** The currency code goes after the amount, as in "$10,000.00 USD". Without a code, only the amount shows. */
export function formatMoney(value: unknown, siblingCurrencyCode?: unknown): string {
  const amount = isMoneyValue(value) ? toAmount(value.amount) : toAmount(value);
  if (amount === undefined) return formatText(value);
  const currencyCode = isMoneyValue(value) ? value.currencyCode : siblingCurrencyCode;
  if (!isCurrencyCode(currencyCode)) return plainAmountFormatter.format(amount);
  const parts = getCurrencyFormatter(currencyCode).formatToParts(amount);
  // Currencies without a symbol of their own print their code in front. The code goes after the amount only.
  const amountText = parts
    .filter((part) => part.type !== "currency" || part.value !== currencyCode)
    .map((part) => part.value)
    .join("")
    .trim();
  return `${amountText} ${currencyCode}`;
}

export function formatNumber(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value) ? numberFormatter.format(value) : formatText(value);
}

export function formatCount(value: unknown): string {
  return Array.isArray(value) ? numberFormatter.format(value.length) : formatNumber(value);
}

/** Text as it shows in a cell: strings as they are, booleans as Yes and No, lists joined, objects as JSON. */
export function formatText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value.every((item) => typeof item === "string" || typeof item === "number")
      ? value.join(", ")
      : JSON.stringify(value);
  }
  if (isPlainObject(value)) return JSON.stringify(value);
  return String(value);
}

export function formatStatusLabel(value: unknown): string {
  return toSentenceCase(formatText(value));
}

/** An empty list counts as a value in a count column, and as empty everywhere else. */
export function isCellEmpty(column: TableColumn, row: TableRow): boolean {
  const value = readCellValue(row, column.key);
  if (Array.isArray(value)) return value.length === 0 && column.format !== "count";
  return isEmptyValue(value);
}

/** The text of one cell. Empty values read "Not set". */
export function formatCellText(column: TableColumn, row: TableRow): string {
  if (isCellEmpty(column, row)) return NOT_SET;
  const value = readCellValue(row, column.key);
  switch (column.format) {
    case "date":
      return formatDate(value);
    case "money":
      return formatMoney(value, column.currencyKey ? readCellValue(row, column.currencyKey) : undefined);
    case "number":
      return formatNumber(value);
    case "count":
      return formatCount(value);
    case "status":
      return formatStatusLabel(value);
    case "text":
    case "long-text":
      return formatText(value);
  }
}
