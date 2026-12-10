import { z } from "zod";

import { readInstalledFiles } from "../get-template";
import { describeUnknownTemplate, findTemplate, type TemplateEntry } from "../templates/catalogue";
import { REGISTERED_TEMPLATES } from "../templates/registered-templates";
import { applyColumnOverrides, type ColumnOverride } from "./apply-column-overrides";
import { DEFAULT_RESOURCE, deriveListPageConfig } from "./derive-list-page-config";
import { generateConfigFile } from "./generate-config-file";
import { inferColumns, toTableColumn } from "./infer-columns";
import { readSampleRows } from "./read-sample-rows";
import { CONFIG_TARGET, renderFillTable } from "./render-fill-table";

const MAXIMUM_RESOURCE_NAME_LENGTH = 60;

export const resourceSchema = z.object({
  singular: z.string().trim().min(1).max(MAXIMUM_RESOURCE_NAME_LENGTH).describe('What one row is, in lowercase, like "order"'),
  plural: z.string().trim().min(1).max(MAXIMUM_RESOURCE_NAME_LENGTH).describe('What the rows are, in lowercase, like "orders"'),
});

export type FillTableInput = {
  template: string;
  /** Parsed JSON, checked here: a list of 1 to 1,000 objects. */
  rows: unknown;
  columns?: ColumnOverride[];
  resource?: z.infer<typeof resourceSchema>;
};

function findFillTableTemplate(
  entries: readonly TemplateEntry[],
  name: string,
): TemplateEntry & { fillTable: NonNullable<TemplateEntry["fillTable"]> } {
  const entry = findTemplate(entries, name);
  if (!entry) throw new Error(describeUnknownTemplate(entries, name));
  if (!entry.fillTable) {
    const supported = entries.filter((candidate) => candidate.fillTable).map((candidate) => candidate.name);
    throw new Error(`The "${name}" template does not take custom columns. fill_table works with: ${supported.join(", ")}.`);
  }
  return { ...entry, fillTable: entry.fillTable };
}

/** Throws with a plain message when the template or the rows are not usable, so the MCP answers with an error. */
export function fillTable(input: FillTableInput, galleryOrigin: string, entries: readonly TemplateEntry[] = REGISTERED_TEMPLATES): string {
  const entry = findFillTableTemplate(entries, input.template);
  const sample = readSampleRows(input.rows);
  if (sample.outcome === "invalid") throw new Error(sample.message);

  const inferred = inferColumns(sample.rows);
  if (inferred.length === 0) throw new Error("The rows have no fields to make columns from. Send objects with at least one field.");
  const columns = applyColumnOverrides(inferred, input.columns ?? [], sample.rows);
  const shownColumns = columns.filter((column) => !column.isHidden);
  if (shownColumns.length === 0) throw new Error("Every column is hidden. Leave at least one column shown.");

  const config = deriveListPageConfig({
    columns: shownColumns.map(toTableColumn),
    rows: sample.rows,
    resource: input.resource ?? DEFAULT_RESOURCE,
  });
  const templateFiles = readInstalledFiles(entry.codeSource).filter((file) => !entry.fillTable.sampleTargets.includes(file.target));

  return renderFillTable({
    entry,
    galleryOrigin,
    rowCount: sample.rows.length,
    columns,
    config,
    isDefaultResource: input.resource === undefined,
    files: [{ target: CONFIG_TARGET, content: generateConfigFile(config) }, ...templateFiles],
  });
}
