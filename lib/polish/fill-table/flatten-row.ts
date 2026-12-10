import {
  isMoneyValue,
  isPlainObject,
  type TableRow,
} from "@/registry/extend-shopify/blocks/list-page/table-columns";

/**
 * Flattens one level: `{ customer: { name: "Ada" } }` becomes `{ "customer.name": "Ada" }`.
 * Arrays stay arrays, because a column shows their count. A money object stays whole.
 * Objects nested deeper stay as objects and show as JSON text. When two fields end up with the
 * same key, the first one wins.
 */
export function flattenRow(row: TableRow): TableRow {
  const flat = new Map<string, unknown>();
  for (const [key, value] of Object.entries(row)) {
    const isNested = isPlainObject(value) && !isMoneyValue(value) && Object.keys(value).length > 0;
    const entries = isNested ? Object.entries(value).map(([child, childValue]) => [`${key}.${child}`, childValue] as const) : [[key, value] as const];
    for (const [flatKey, flatValue] of entries) {
      if (!flat.has(flatKey)) flat.set(flatKey, flatValue);
    }
  }
  return Object.fromEntries(flat);
}

/** A flattened row's value for a column key. A key the row lacks is undefined, even when it names an Object.prototype member. */
export function readFlatValue(flatRow: TableRow, key: string): unknown {
  return Object.hasOwn(flatRow, key) ? flatRow[key] : undefined;
}
