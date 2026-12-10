import { deriveListPageConfig } from "@/lib/polish/fill-table/derive-list-page-config";
import { flattenRow } from "@/lib/polish/fill-table/flatten-row";
import { inferColumns, toTableColumn } from "@/lib/polish/fill-table/infer-columns";
import { readSampleRowsFromText } from "@/lib/polish/fill-table/read-sample-rows";
import { type ListPageConfig, type Resource } from "@/registry/extend-shopify/blocks/list-page/list-page-types";
import { type TableRow } from "@/registry/extend-shopify/blocks/list-page/table-columns";

export type PastedTable =
  | { outcome: "blank" }
  | { outcome: "invalid"; message: string }
  /** `rows` are flattened one level, so every column key is a field of the row. */
  | { outcome: "rows"; config: ListPageConfig; rows: TableRow[] };

const NO_FIELDS_MESSAGE = "These rows have no fields to make columns from. Add at least one field to each object.";

/** Reads pasted text with the same flattening, column inference and controls as the fill_table tool. */
export function readPastedTable(text: string, resource: Resource): PastedTable {
  const sample = readSampleRowsFromText(text);
  if (sample.outcome !== "rows") return sample;
  const columns = inferColumns(sample.rows).filter((column) => !column.isHidden);
  if (columns.length === 0) return { outcome: "invalid", message: NO_FIELDS_MESSAGE };
  const config = deriveListPageConfig({ columns: columns.map(toTableColumn), rows: sample.rows, resource });
  return { outcome: "rows", config, rows: sample.rows.map(flattenRow) };
}
