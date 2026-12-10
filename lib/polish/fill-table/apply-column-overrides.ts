import { z } from "zod";

import {
  COLUMN_FORMATS,
  getAlignment,
  type TableRow,
} from "@/registry/extend-shopify/blocks/list-page-table/table-columns";

import { flattenRow } from "./flatten-row";
import { buildColumn, type InferredColumn } from "./infer-columns";

export const columnOverrideSchema = z.object({
  key: z.string().min(1).describe("The key of an inferred column, like customer.name"),
  label: z.string().min(1).optional(),
  format: z.enum(COLUMN_FORMATS).optional(),
  isHidden: z.boolean().optional(),
});

export type ColumnOverride = z.infer<typeof columnOverrideSchema>;

function listKeys(columns: readonly InferredColumn[]): string {
  return columns.map((column) => column.key).join(", ");
}

function applyOverride(column: InferredColumn, override: ColumnOverride, flatRows: readonly TableRow[]): InferredColumn {
  const label = override.label ?? column.label;
  const isHidden = override.isHidden ?? column.isHidden;
  if (!override.format || override.format === column.format) return { ...column, label, isHidden };
  // A new format rebuilds the column, so a status gets its tones and a money column loses a stale currency key.
  const values = flatRows.map((row) => row[column.key]);
  const rebuilt = buildColumn(column.key, override.format, values, column.currencyKey);
  return { ...rebuilt, label, alignment: getAlignment(override.format), isHidden };
}

/** Throws when an override names a key that is not an inferred column, so the agent can fix its request. */
export function applyColumnOverrides(
  columns: readonly InferredColumn[],
  overrides: readonly ColumnOverride[],
  rows: readonly TableRow[],
): InferredColumn[] {
  const unknownKey = overrides.find((override) => !columns.some((column) => column.key === override.key));
  if (unknownKey) {
    throw new Error(`The columns override names "${unknownKey.key}", which is not a column. The columns are: ${listKeys(columns)}.`);
  }
  const flatRows = rows.map(flattenRow);
  return columns.map((column) => {
    const override = overrides.find((candidate) => candidate.key === column.key);
    return override ? applyOverride(column, override, flatRows) : column;
  });
}
