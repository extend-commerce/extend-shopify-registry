import type { TableColumn } from "@/registry/extend-shopify/blocks/list-page-table/table-columns";

const MAXIMUM_LINE_LENGTH = 100;

function renderStatusTones(tones: NonNullable<TableColumn["statusTones"]>): string {
  const entries = Object.entries(tones).map(([value, tone]) => `${JSON.stringify(value)}: ${JSON.stringify(tone)}`);
  return `statusTones: { ${entries.join(", ")} }`;
}

function renderColumn(column: TableColumn): string {
  const fields = [
    `key: ${JSON.stringify(column.key)}`,
    `label: ${JSON.stringify(column.label)}`,
    `format: ${JSON.stringify(column.format)}`,
    ...(column.currencyKey ? [`currencyKey: ${JSON.stringify(column.currencyKey)}`] : []),
    ...(column.statusTones ? [renderStatusTones(column.statusTones)] : []),
  ];
  const oneLine = `  { ${fields.join(", ")} },`;
  if (oneLine.length <= MAXIMUM_LINE_LENGTH) return oneLine;
  return ["  {", ...fields.map((field) => `    ${field},`), "  },"].join("\n");
}

export function generateColumnsFile(columns: readonly TableColumn[]): string {
  return [
    'import { type TableColumn } from "./table-columns";',
    "",
    "export const columns: TableColumn[] = [",
    ...columns.map(renderColumn),
    "];",
    "",
  ].join("\n");
}
