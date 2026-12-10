import { buildInstallCommand, type TemplateEntry } from "../templates/catalogue";
import { type RenderedCodeFile } from "../templates/render-template";
import { type InferredColumn } from "./infer-columns";

const COLUMN_COUNT_TO_WARN_AT = 8;
const COLUMNS_DIRECTORY = "components/list-page-table";

export type FillTableReport = {
  entry: TemplateEntry;
  galleryOrigin: string;
  rowCount: number;
  columns: InferredColumn[];
  columnsFile: string;
  tableFiles: RenderedCodeFile[];
};

function describeColumn(column: InferredColumn, columns: readonly InferredColumn[]): string {
  const notes: string[] = [];
  if (column.currencyKey) notes.push(`amount, the currency code comes from \`${column.currencyKey}\``);
  const amountColumn = columns.find((candidate) => candidate.currencyKey === column.key);
  if (column.isHidden && amountColumn) notes.push(`hidden, it shows after the amount in \`${amountColumn.key}\``);
  else if (column.isHidden) notes.push("hidden");
  if (column.statusTones) {
    notes.push(Object.entries(column.statusTones).map(([value, tone]) => `${value}: ${tone}`).join(", "));
  }
  return `| \`${column.key}\` | ${column.label} | ${column.format} | ${column.alignment} | ${notes.join("; ")} |`;
}

function renderCodeFile(file: RenderedCodeFile): string {
  const language = file.target.endsWith(".tsx") ? "tsx" : "ts";
  return [`#### \`${file.target}\``, "", `\`\`\`${language}`, file.content.trimEnd(), "```", ""].join("\n");
}

function renderUsage(): string {
  return [
    "```tsx",
    'import { columns } from "@/components/list-page-table/columns";',
    'import { ListPageTable } from "@/components/list-page-table/list-page-table";',
    "",
    '<s-page heading="Rows" inlineSize="large">',
    '  <ListPageTable columns={columns} rows={rows} resourceName="rows" />',
    "</s-page>",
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
  const { entry, columns } = report;
  const shownCount = columns.filter((column) => !column.isHidden).length;
  const warnings = renderWarnings(columns);
  return [
    `# Table for ${entry.name}`,
    "",
    `Read ${report.rowCount} ${report.rowCount === 1 ? "row" : "rows"}. ${shownCount} ${shownCount === 1 ? "column" : "columns"} shown.`,
    `Gallery: ${report.galleryOrigin}${entry.galleryPath} (paste the same JSON in the box to see it).`,
    "",
    "## Columns",
    "",
    "| Key | Label | Format | Alignment | Notes |",
    "| --- | --- | --- | --- | --- |",
    ...columns.map((column) => describeColumn(column, columns)),
    "",
    "Change a label, a format or a column's visibility by calling fill_table again with `columns`, or edit `columns.ts`. Formats: text, long-text, date, money, status, number, count.",
    ...warnings.flatMap((warning) => ["", warning]),
    "",
    "## Use it",
    "",
    `Install the table: \`${buildInstallCommand(entry.tableCodeSource ?? entry.codeSource)}\` (it needs the use-wc hook, which the install adds). Then save \`columns.ts\` below next to it. Pass rows as your API returns them: nested fields are read by key, so there is nothing to flatten. Set \`resourceName\` to the plural of your resource, like "orders". It words the loading and empty states. Pass \`emptyState\` to tell merchants the next step.`,
    "",
    renderUsage(),
    "",
    "## Code",
    "",
    renderCodeFile({ target: `${COLUMNS_DIRECTORY}/columns.ts`, content: report.columnsFile }),
    ...report.tableFiles.map(renderCodeFile),
  ].join("\n");
}
