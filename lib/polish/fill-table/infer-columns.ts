import { isEmptyValue, getAlignment, type Alignment, type TableColumn, type TableRow } from "@/registry/extend-shopify/blocks/list-page/table-columns";
import { toSentenceCase } from "@/registry/extend-shopify/blocks/list-page/format-cell-value";

import { flattenRow, readFlatValue } from "./flatten-row";
import { inferColumnFormat } from "./infer-column-format";
import { findCurrencyKey, isMoneyAmountField } from "./money-detection";
import { getStatusTones } from "./status-detection";

/** `isHidden` is true for a currency-code field that shows after an amount instead of in its own column. */
export type InferredColumn = TableColumn & { alignment: Alignment; isHidden: boolean };

function collectKeys(flatRows: readonly TableRow[]): string[] {
  const keys = new Set<string>();
  for (const row of flatRows) {
    for (const key of Object.keys(row)) keys.add(key);
  }
  return [...keys];
}

export function buildColumn(
  key: string,
  format: TableColumn["format"],
  nonEmptyValues: readonly unknown[],
  currencyKey?: string,
): TableColumn {
  return {
    key,
    label: toSentenceCase(key),
    format,
    ...(format === "money" && currencyKey ? { currencyKey } : {}),
    ...(format === "status" ? { statusTones: getStatusTones(nonEmptyValues) } : {}),
  };
}

/**
 * One column per field, in the order the fields first appear. Fields are flattened one level first.
 * See money-detection.ts and status-detection.ts for how money and status are told apart.
 */
export function inferColumns(rows: readonly TableRow[]): InferredColumn[] {
  const flatRows = rows.map(flattenRow);
  const nonEmptyValuesByKey = new Map(
    collectKeys(flatRows).map((key) => [key, flatRows.map((row) => readFlatValue(row, key)).filter((value) => !isEmptyValue(value))]),
  );

  const columns = [...nonEmptyValuesByKey].map(([key, values]) => {
    const currencyKey = isMoneyAmountField(key, values) ? findCurrencyKey(key, nonEmptyValuesByKey) : undefined;
    const format = currencyKey ? "money" : inferColumnFormat(key, values);
    return buildColumn(key, format, values, currencyKey);
  });

  const hiddenKeys = new Set(columns.flatMap((column) => (column.currencyKey ? [column.currencyKey] : [])));
  return columns.map((column) => ({ ...column, alignment: getAlignment(column.format), isHidden: hiddenKeys.has(column.key) }));
}

/** Drops what only the report needs, leaving the column the page reads. */
export function toTableColumn(column: InferredColumn): TableColumn {
  const { key, label, format, currencyKey, statusTones } = column;
  return { key, label, format, ...(currencyKey ? { currencyKey } : {}), ...(statusTones ? { statusTones } : {}) };
}
