import { splitWords } from "@/registry/extend-shopify/blocks/list-page-table/format-cell-value";
import {
  isCurrencyCode,
  isDecimalString,
  isMoneyValue,
} from "@/registry/extend-shopify/blocks/list-page-table/table-columns";

/**
 * Two shapes count as money, and nothing else does:
 * 1. Shopify's MoneyV2: an object with exactly `amount` and `currencyCode`.
 * 2. An amount next to a currency code: a number (or a decimal string) whose last name word is one of
 *    MONEY_WORDS, with a sibling field in the same object called `currency` or `currencyCode` that holds
 *    three-letter codes. This one does read the field name, because a number alone says nothing about
 *    money. A number without a currency sibling stays a plain number.
 */
const MONEY_WORDS = new Set([
  "amount",
  "price",
  "total",
  "subtotal",
  "cost",
  "balance",
  "fee",
  "tax",
  "revenue",
  "refund",
  "discount",
  "credit",
  "charge",
  "payment",
  "spend",
  "income",
  "budget",
]);

const CURRENCY_FIELD_NAMES = new Set(["currency", "currencycode"]);

function splitKey(key: string): { prefix: string; name: string } {
  const lastDot = key.lastIndexOf(".");
  return { prefix: key.slice(0, lastDot + 1), name: key.slice(lastDot + 1) };
}

function isAmount(value: unknown): boolean {
  return (typeof value === "number" && Number.isFinite(value)) || isDecimalString(value);
}

export function isMoneyObjectColumn(nonEmptyValues: readonly unknown[]): boolean {
  return nonEmptyValues.length > 0 && nonEmptyValues.every(isMoneyValue);
}

export function isMoneyAmountField(key: string, nonEmptyValues: readonly unknown[]): boolean {
  const hasMoneyWord = splitWords(splitKey(key).name).some((word) => MONEY_WORDS.has(word));
  return hasMoneyWord && nonEmptyValues.length > 0 && nonEmptyValues.every(isAmount);
}

/** Finds the sibling currency-code field of an amount field, or undefined when there is none. */
export function findCurrencyKey(
  amountKey: string,
  nonEmptyValuesByKey: ReadonlyMap<string, readonly unknown[]>,
): string | undefined {
  const { prefix } = splitKey(amountKey);
  for (const [candidateKey, values] of nonEmptyValuesByKey) {
    const candidate = splitKey(candidateKey);
    const isSibling = candidate.prefix === prefix;
    const isCurrencyField = CURRENCY_FIELD_NAMES.has(candidate.name.toLowerCase().replace(/[^a-z]/g, ""));
    if (isSibling && isCurrencyField && values.length > 0 && values.every(isCurrencyCode)) return candidateKey;
  }
  return undefined;
}
