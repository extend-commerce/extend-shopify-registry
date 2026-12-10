import { flattenRow } from "@/lib/polish/fill-table/flatten-row";
import { inferColumns, type InferredColumn } from "@/lib/polish/fill-table/infer-columns";
import { readSampleRowsFromText } from "@/lib/polish/fill-table/read-sample-rows";
import { type TableRow } from "@/registry/extend-shopify/blocks/list-page-table/table-columns";

export type PastedTable =
  | { outcome: "blank" }
  | { outcome: "invalid"; message: string }
  /** `columns` are the columns shown. `rows` are flattened one level, so every column key is a field of the row. */
  | { outcome: "rows"; columns: InferredColumn[]; rows: TableRow[] };

const NO_FIELDS_MESSAGE = "These rows have no fields to make columns from. Add at least one field to each object.";

/** Reads pasted text with the same flattening and column inference as the fill_table tool. */
export function readPastedTable(text: string): PastedTable {
  const sample = readSampleRowsFromText(text);
  if (sample.outcome !== "rows") return sample;
  const columns = inferColumns(sample.rows).filter((column) => !column.isHidden);
  if (columns.length === 0) return { outcome: "invalid", message: NO_FIELDS_MESSAGE };
  return { outcome: "rows", columns, rows: sample.rows.map(flattenRow) };
}
