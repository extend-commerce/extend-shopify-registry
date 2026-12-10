import {
  isMoneyValue,
  isPlainObject,
  type TableRow,
} from "@/registry/extend-shopify/blocks/list-page-table/table-columns";

/**
 * Flattens one level: `{ customer: { name: "Ada" } }` becomes `{ "customer.name": "Ada" }`.
 * Arrays stay arrays, because a column shows their count. A money object stays whole.
 * Objects nested deeper stay as objects and show as JSON text. When two fields end up with the
 * same key, the first one wins.
 */
export function flattenRow(row: TableRow): TableRow {
  const flat: TableRow = {};
  for (const [key, value] of Object.entries(row)) {
    const isNested = isPlainObject(value) && !isMoneyValue(value) && Object.keys(value).length > 0;
    const entries = isNested ? Object.entries(value).map(([child, childValue]) => [`${key}.${child}`, childValue] as const) : [[key, value] as const];
    for (const [flatKey, flatValue] of entries) {
      if (!(flatKey in flat)) flat[flatKey] = flatValue;
    }
  }
  return flat;
}
