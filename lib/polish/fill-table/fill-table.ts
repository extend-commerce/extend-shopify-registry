import { readInstalledFiles } from "../get-template";
import { REGISTERED_TEMPLATES } from "../templates/registered-templates";
import { describeUnknownTemplate, findTemplate, type TemplateEntry } from "../templates/catalogue";
import { applyColumnOverrides, type ColumnOverride } from "./apply-column-overrides";
import { generateColumnsFile } from "./generate-columns-file";
import { inferColumns } from "./infer-columns";
import { readSampleRows } from "./read-sample-rows";
import { renderFillTable } from "./render-fill-table";

export type FillTableInput = {
  template: string;
  /** Parsed JSON, checked here: a list of 1 to 1,000 objects. */
  rows: unknown;
  columns?: ColumnOverride[];
};

function findTableTemplate(entries: readonly TemplateEntry[], name: string): TemplateEntry & { tableCodeSource: string } {
  const entry = findTemplate(entries, name);
  if (!entry) throw new Error(describeUnknownTemplate(entries, name));
  if (!entry.tableCodeSource) {
    const supported = entries.filter((candidate) => candidate.tableCodeSource).map((candidate) => candidate.name);
    throw new Error(`The "${name}" template does not take custom columns. fill_table works with: ${supported.join(", ")}.`);
  }
  return { ...entry, tableCodeSource: entry.tableCodeSource };
}

/** Throws with a plain message when the template or the rows are not usable, so the MCP answers with an error. */
export function fillTable(input: FillTableInput, galleryOrigin: string, entries: readonly TemplateEntry[] = REGISTERED_TEMPLATES): string {
  const entry = findTableTemplate(entries, input.template);
  const sample = readSampleRows(input.rows);
  if (sample.outcome === "invalid") throw new Error(sample.message);

  const inferred = inferColumns(sample.rows);
  if (inferred.length === 0) throw new Error("The rows have no fields to make columns from. Send objects with at least one field.");
  const columns = applyColumnOverrides(inferred, input.columns ?? [], sample.rows);
  const shownColumns = columns.filter((column) => !column.isHidden);
  if (shownColumns.length === 0) throw new Error("Every column is hidden. Leave at least one column shown.");

  return renderFillTable({
    entry,
    galleryOrigin,
    rowCount: sample.rows.length,
    columns,
    columnsFile: generateColumnsFile(shownColumns),
    tableFiles: readInstalledFiles(entry.tableCodeSource),
  });
}
