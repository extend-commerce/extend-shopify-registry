export const COLUMN_FORMATS = ["text", "long-text", "date", "money", "status", "number", "count"] as const;

export type ColumnFormat = (typeof COLUMN_FORMATS)[number];

export const BADGE_TONES = ["neutral", "info", "success", "warning", "critical"] as const;

export type BadgeTone = (typeof BADGE_TONES)[number];

export type TableColumn = {
  /** Where the value sits in a row. Nested fields use dots, like "customer.name". */
  key: string;
  label: string;
  format: ColumnFormat;
  /** Money only: the key of the sibling field that holds the currency code, for rows whose amount is a plain number. */
  currencyKey?: string;
  /** Status only: the badge tone for each raw value. Values not listed get the neutral tone. */
  statusTones?: Record<string, BadgeTone>;
};

export type TableRow = Record<string, unknown>;

export type MoneyValue = { amount: number | string; currencyCode: string };

export type ListSlot = "primary" | "secondary" | "labeled";

export type HeaderFormat = "base" | "currency" | "numeric";

export type Alignment = "start" | "end";

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;
const DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;

export function isCurrencyCode(value: unknown): value is string {
  return typeof value === "string" && CURRENCY_CODE_PATTERN.test(value);
}

export function isDecimalString(value: unknown): value is string {
  return typeof value === "string" && DECIMAL_PATTERN.test(value);
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The shape of Shopify's MoneyV2: an amount (a number, or a decimal string) and a three-letter currency code. */
export function isMoneyValue(value: unknown): value is MoneyValue {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value);
  if (keys.length !== 2 || !keys.includes("amount") || !keys.includes("currencyCode")) return false;
  const { amount, currencyCode } = value;
  const isAmount = (typeof amount === "number" && Number.isFinite(amount)) || isDecimalString(amount);
  return isAmount && isCurrencyCode(currencyCode);
}

export function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return false;
  return isPlainObject(value) && Object.keys(value).length === 0;
}

/** Reads a field by its key. A key that is a field of the row itself wins, then the key is read as a path. */
export function readCellValue(row: TableRow, key: string): unknown {
  if (Object.hasOwn(row, key)) return row[key];
  let current: unknown = row;
  for (const segment of key.split(".")) {
    if (!isPlainObject(current) || !Object.hasOwn(current, segment)) return undefined;
    current = current[segment];
  }
  return current;
}

export function getAlignment(format: ColumnFormat): Alignment {
  return format === "number" || format === "money" || format === "count" ? "end" : "start";
}

export function getHeaderFormat(format: ColumnFormat): HeaderFormat {
  if (format === "money") return "currency";
  return getAlignment(format) === "end" ? "numeric" : "base";
}

/** The first column is the title of a stacked row on mobile. The first status column goes under it. */
export function getListSlot(columns: readonly TableColumn[], index: number): ListSlot {
  if (index === 0) return "primary";
  const firstStatusIndex = columns.findIndex((column) => column.format === "status");
  return index === firstStatusIndex ? "secondary" : "labeled";
}
