import { formatText, isIsoDate, splitWords } from "@/registry/extend-shopify/blocks/list-page/format-cell-value";
import { isCurrencyCode, type ColumnFormat } from "@/registry/extend-shopify/blocks/list-page/table-columns";

import { isMoneyObjectColumn } from "./money-detection";
import { isStatusColumn } from "./status-detection";

/** Text longer than this is long text. It truncates in the table, and the cell title shows the rest. */
const LONG_TEXT_LENGTH = 60;

// A whole number named id, number, code or year is a label, not a quantity. "1,001" would be wrong for it.
const IDENTIFIER_WORDS = new Set([
  "id",
  "sku",
  "number",
  "no",
  "code",
  "year",
  "zip",
  "postcode",
  "phone",
  "ref",
  "reference",
  "barcode",
  "isbn",
  "gtin",
  "upc",
  "ean",
  "serial",
  "pin",
]);

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isIdentifierKey(key: string): boolean {
  return IDENTIFIER_WORDS.has(splitWords(key).at(-1) ?? "");
}

/** Picks a format from the non-empty values of one column. Money next to a currency code is decided by the caller. */
export function inferColumnFormat(key: string, nonEmptyValues: readonly unknown[]): ColumnFormat {
  if (nonEmptyValues.length === 0) return "text";
  if (isMoneyObjectColumn(nonEmptyValues)) return "money";
  if (nonEmptyValues.every(Array.isArray)) return "count";
  if (nonEmptyValues.every(isIsoDate)) return "date";
  if (nonEmptyValues.every(isFiniteNumber)) {
    const isIdentifier = isIdentifierKey(key) && nonEmptyValues.every(Number.isInteger);
    return isIdentifier ? "text" : "number";
  }
  if (nonEmptyValues.every(isCurrencyCode)) return "text";
  if (isStatusColumn(key, nonEmptyValues)) return "status";
  return nonEmptyValues.some((value) => formatText(value).length > LONG_TEXT_LENGTH) ? "long-text" : "text";
}
