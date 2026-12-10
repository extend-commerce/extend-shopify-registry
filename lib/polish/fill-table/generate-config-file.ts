import type { ListPageConfig } from "@/registry/extend-shopify/blocks/list-page/list-page-types";
import type { TableColumn } from "@/registry/extend-shopify/blocks/list-page/table-columns";

const MAXIMUM_LINE_LENGTH = 100;

function renderStatusTones(tones: NonNullable<TableColumn["statusTones"]>): string {
  const entries = Object.entries(tones).map(([value, tone]) => `${JSON.stringify(value)}: ${JSON.stringify(tone)}`);
  return `statusTones: { ${entries.join(", ")} }`;
}

function renderObject(fields: readonly string[]): string {
  const oneLine = `    { ${fields.join(", ")} },`;
  if (oneLine.length <= MAXIMUM_LINE_LENGTH) return oneLine;
  return ["    {", ...fields.map((field) => `      ${field},`), "    },"].join("\n");
}

function renderColumn(column: TableColumn): string {
  return renderObject([
    `key: ${JSON.stringify(column.key)}`,
    `label: ${JSON.stringify(column.label)}`,
    `format: ${JSON.stringify(column.format)}`,
    ...(column.currencyKey ? [`currencyKey: ${JSON.stringify(column.currencyKey)}`] : []),
    ...(column.statusTones ? [renderStatusTones(column.statusTones)] : []),
  ]);
}

function renderList(name: string, items: readonly string[]): string[] {
  return items.length === 0 ? [`  ${name}: [],`] : [`  ${name}: [`, ...items, "  ],"];
}

/** Writes the config as a TypeScript file an app can keep and edit. */
export function generateConfigFile(config: ListPageConfig): string {
  const { resource } = config;
  return [
    'import { type ListPageConfig } from "./list-page-types";',
    "",
    "export const listPageConfig: ListPageConfig = {",
    `  resource: { singular: ${JSON.stringify(resource.singular)}, plural: ${JSON.stringify(resource.plural)} },`,
    ...renderList("columns", config.columns.map(renderColumn)),
    `  searchKeys: ${JSON.stringify(config.searchKeys)},`,
    ...renderList(
      "filters",
      config.filters.map((filter) =>
        renderObject([`key: ${JSON.stringify(filter.key)}`, `label: ${JSON.stringify(filter.label)}`, `kind: ${JSON.stringify(filter.kind)}`]),
      ),
    ),
    ...renderList(
      "sorts",
      config.sorts.map((option) =>
        renderObject([
          `id: ${JSON.stringify(option.id)}`,
          `label: ${JSON.stringify(option.label)}`,
          `key: ${JSON.stringify(option.key)}`,
          `direction: ${JSON.stringify(option.direction)}`,
        ]),
      ),
    ),
    `  defaultSortId: ${JSON.stringify(config.defaultSortId)},`,
    "};",
    "",
  ].join("\n");
}
