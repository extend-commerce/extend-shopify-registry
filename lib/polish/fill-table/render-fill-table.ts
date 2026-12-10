import { type ListPageConfig } from "@/registry/extend-shopify/blocks/list-page/list-page-types";

import { buildInstallCommand, type TemplateEntry } from "../templates/catalogue";
import { type RenderedCodeFile } from "../templates/render-template";
import { type InferredColumn } from "./infer-columns";

const COLUMN_COUNT_TO_WARN_AT = 8;
export const CONFIG_TARGET = "components/list-page/list-page-config.ts";

export type FillTableReport = {
  entry: TemplateEntry;
  galleryOrigin: string;
  rowCount: number;
  /** Every inferred column, hidden ones too. */
  columns: InferredColumn[];
  config: ListPageConfig;
  isDefaultResource: boolean;
  files: RenderedCodeFile[];
};

// Keys and values come from the merchant's data. A pipe would end a table cell and a line break would end the row.
function toSingleLine(text: string): string {
  return text.replace(/\s*[\r\n]+\s*/g, " ");
}

function escapeTableCell(text: string): string {
  return toSingleLine(text).replaceAll("|", "\\|");
}

// A backtick inside the text needs a longer fence around it.
function toCodeSpan(text: string): string {
  const singleLine = toSingleLine(text);
  const longestRun = Math.max(0, ...(singleLine.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longestRun + 1);
  return longestRun === 0 ? `${fence}${singleLine}${fence}` : `${fence} ${singleLine} ${fence}`;
}

function describeColumn(column: InferredColumn, columns: readonly InferredColumn[]): string {
  const notes: string[] = [];
  if (column.currencyKey) notes.push(`amount, the currency code comes from ${toCodeSpan(column.currencyKey)}`);
  const amountColumn = columns.find((candidate) => candidate.currencyKey === column.key);
  if (column.isHidden && amountColumn) notes.push(`hidden, it shows after the amount in ${toCodeSpan(amountColumn.key)}`);
  else if (column.isHidden) notes.push("hidden");
  if (column.statusTones) {
    notes.push(Object.entries(column.statusTones).map(([value, tone]) => `${value}: ${tone}`).join(", "));
  }
  const cells = [toCodeSpan(column.key), column.label, column.format, column.alignment, notes.join("; ")];
  return `| ${cells.map(escapeTableCell).join(" | ")} |`;
}

function renderCodeFile(file: RenderedCodeFile): string {
  const language = file.target.endsWith(".tsx") ? "tsx" : "ts";
  return [`#### \`${file.target}\``, "", `\`\`\`${language}`, file.content.trimEnd(), "```", ""].join("\n");
}

function renderBullets(items: readonly string[], emptyText: string): string[] {
  return items.length === 0 ? [emptyText] : items.map((item) => `- ${item}`);
}

function renderResourceLine(report: FillTableReport): string {
  const { singular, plural } = report.config.resource;
  if (!report.isDefaultResource) return `Resource: "${toSingleLine(singular)}" and "${toSingleLine(plural)}". They word the heading, the actions, the search and the empty states.`;
  return `Resource: no name was given, so the page says "${singular}" and "${plural}" (Create ${singular}, Export ${plural}, Search ${plural}). Call fill_table again with \`resource: { "singular": "order", "plural": "orders" }\` to name it.`;
}

function renderUsage(): string {
  return [
    "```tsx",
    'import { ListPage } from "@/components/list-page/list-page";',
    'import { listPageConfig } from "@/components/list-page/list-page-config";',
    "",
    "<ListPage",
    "  config={listPageConfig}",
    "  rows={rows}",
    "  isLoading={isLoading}",
    '  bulkActions={[{ id: "delete", label: "Delete", isDestructive: true }]}',
    "  onBulkAction={(actionId, ids) => {}}",
    "  getRowHref={(row) => `/${String(row.id)}`}",
    "/>",
    "```",
  ].join("\n");
}

function renderWarnings(columns: readonly InferredColumn[]): string[] {
  const shownCount = columns.filter((column) => !column.isHidden).length;
  if (shownCount <= COLUMN_COUNT_TO_WARN_AT) return [];
  return [
    `This table has ${shownCount} columns. TAB-05 says keep columns few. Hide the ones merchants do not need with \`columns: [{ "key": "...", "isHidden": true }]\`.`,
  ];
}

export function renderFillTable(report: FillTableReport): string {
  const { entry, config, columns } = report;
  const shownCount = config.columns.length;
  const searchColumns = config.searchKeys.map((key) => toSingleLine(config.columns.find((column) => column.key === key)?.label ?? key));
  return [
    `# ${entry.title} with your columns`,
    "",
    `Read ${report.rowCount} ${report.rowCount === 1 ? "row" : "rows"}. ${shownCount} ${shownCount === 1 ? "column" : "columns"} shown.`,
    renderResourceLine(report),
    `Gallery: ${report.galleryOrigin}${entry.galleryPath} (paste the same JSON in the box to see it).`,
    "",
    "## Columns",
    "",
    "| Key | Label | Format | Alignment | Notes |",
    "| --- | --- | --- | --- | --- |",
    ...columns.map((column) => describeColumn(column, columns)),
    "",
    "Change a label, a format or a column's visibility by calling fill_table again with `columns`, or edit the config file. Formats: text, long-text, date, money, status, number, count.",
    ...renderWarnings(columns).flatMap((warning) => ["", warning]),
    "",
    "## Controls built from the columns",
    "",
    `Search covers: ${searchColumns.length === 0 ? "nothing, because no column is text, so the search box is left out" : searchColumns.join(", ")}.`,
    "",
    "Filters:",
    ...renderBullets(
      config.filters.map((filter) => `${toSingleLine(filter.label)} (${filter.kind}, reads ${toCodeSpan(filter.key)})`),
      "- None. No column is a status or holds a currency code.",
    ),
    "",
    "Sort options:",
    ...renderBullets(
      config.sorts.map((option) => `${toSingleLine(option.label)}${option.id === config.defaultSortId ? " (the default)" : ""}`),
      "- None.",
    ),
    "",
    "Bulk actions are yours: pass `bulkActions` and `onBulkAction`. A destructive action asks for confirmation in a modal.",
    "",
    "## Use it",
    "",
    `Install the page: \`${buildInstallCommand(entry.codeSource)}\` (it adds the use-wc hook and the sample price list files). Then save \`list-page-config.ts\` below next to it. The sample file \`price-list.ts\` is not needed for your resource. Pass rows as your API returns them: nested fields are read by key, so there is nothing to flatten. Point \`getRowHref\` at the detail page. Saved views are optional: see get_template.`,
    "",
    renderUsage(),
    "",
    "## Code",
    "",
    ...report.files.map(renderCodeFile),
  ].join("\n");
}
