import { type ListPageConfig } from "@/registry/extend-shopify/blocks/list-page/list-page-types";

function listLabels(labels: readonly string[], none: string): string {
  return labels.length === 0 ? none : labels.join(", ");
}

/** What the page built from pasted rows does, in place of the template's notes about the price list sample. */
export function describePastedPage(config: ListPageConfig, rowCount: number): string[] {
  const { resource } = config;
  const searchLabels = config.searchKeys.map((key) => config.columns.find((column) => column.key === key)?.label ?? key);
  return [
    `Your ${rowCount} ${rowCount === 1 ? "row" : "rows"} gave ${config.columns.length} ${config.columns.length === 1 ? "column" : "columns"}. The page is the list page template with a config written from them, the same one fill_table returns.`,
    `The resource is "${resource.singular}" and "${resource.plural}". It words the heading, Create ${resource.singular}, Export ${resource.plural}, the search and the empty states.`,
    `Search covers: ${listLabels(searchLabels, "nothing, so the search box is left out")}.`,
    `Filters: ${listLabels(config.filters.map((filter) => filter.label), "none")}.`,
    `Sort options: ${listLabels(config.sorts.map((option) => option.label), "none")}.`,
    "Bulk actions are yours: pass bulkActions and onBulkAction. The preview passes one destructive Delete to show the confirmation.",
    "Rows are read by key, so nested fields need no flattening in your app. Point getRowHref at your detail page.",
  ];
}
