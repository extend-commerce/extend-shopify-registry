import {
  type ListFilter,
  type ListPageConfig,
  type Resource,
  type SortOption,
} from "@/registry/extend-shopify/blocks/list-page/list-page-types";
import {
  isCurrencyCode,
  isEmptyValue,
  readCellValue,
  type TableColumn,
  type TableRow,
} from "@/registry/extend-shopify/blocks/list-page/table-columns";

import { flattenRow } from "./flatten-row";

/** Used when the caller names no resource. The report says so, because the copy then names an "item". */
export const DEFAULT_RESOURCE: Resource = { singular: "item", plural: "items" };

type CurrencySource = { key: string; ownerLabel: string; isOwnColumn: boolean };

function isCurrencyCodeColumn(column: TableColumn, rows: readonly TableRow[]): boolean {
  const values = rows.map((row) => readCellValue(row, column.key)).filter((value) => !isEmptyValue(value));
  return column.format === "text" && values.length > 0 && values.every(isCurrencyCode);
}

// A money object holds its code at `<key>.currencyCode`. An amount beside a currency field names that field.
function findCurrencySources(columns: readonly TableColumn[], rows: readonly TableRow[]): CurrencySource[] {
  const sources = columns.flatMap((column): CurrencySource[] => {
    if (column.format === "money") {
      const key = column.currencyKey ?? `${column.key}.currencyCode`;
      return [{ key, ownerLabel: column.label, isOwnColumn: false }];
    }
    return isCurrencyCodeColumn(column, rows) ? [{ key: column.key, ownerLabel: column.label, isOwnColumn: true }] : [];
  });
  return sources.filter((source, index) => sources.findIndex((other) => other.key === source.key) === index);
}

/** One status filter per status column and one currency filter per place a currency code lives. */
function deriveFilters(columns: readonly TableColumn[], rows: readonly TableRow[]): ListFilter[] {
  const statusFilters = columns
    .filter((column) => column.format === "status")
    .map((column): ListFilter => ({ key: column.key, label: column.label, kind: "status" }));
  const sources = findCurrencySources(columns, rows);
  const currencyFilters = sources.map((source): ListFilter => {
    if (source.isOwnColumn) return { key: source.key, label: source.ownerLabel, kind: "currency" };
    return { key: source.key, label: sources.length === 1 ? "Currency" : `${source.ownerLabel} currency`, kind: "currency" };
  });
  return [...statusFilters, ...currencyFilters];
}

function describeSort(column: TableColumn): { ascending: string; descending: string } {
  if (column.format === "date") {
    return { ascending: `${column.label}, oldest first`, descending: `${column.label}, newest first` };
  }
  if (column.format === "text") return { ascending: `${column.label}, A–Z`, descending: `${column.label}, Z–A` };
  return { ascending: `${column.label}, low to high`, descending: `${column.label}, high to low` };
}

const SORTABLE_FORMATS: readonly TableColumn["format"][] = ["text", "date", "number", "money", "count"];

function deriveSorts(columns: readonly TableColumn[]): SortOption[] {
  return columns
    .filter((column) => SORTABLE_FORMATS.includes(column.format))
    .flatMap((column) => {
      const { ascending, descending } = describeSort(column);
      return [
        { id: `${column.key}:asc`, label: ascending, key: column.key, direction: "asc" as const },
        { id: `${column.key}:desc`, label: descending, key: column.key, direction: "desc" as const },
      ];
    });
}

/**
 * Search covers the text columns. Each status column and each currency code becomes a filter. Every
 * text, date, number, money and count column can be sorted. Rows start with the newest date first, and
 * in the order they come in when there is no date column.
 */
export function deriveListPageConfig({
  columns,
  rows,
  resource,
}: {
  columns: readonly TableColumn[];
  rows: readonly TableRow[];
  resource: Resource;
}): ListPageConfig {
  const flatRows = rows.map(flattenRow);
  const sorts = deriveSorts(columns);
  const newestDate = columns.find((column) => column.format === "date");
  return {
    resource,
    columns: [...columns],
    searchKeys: columns.filter((column) => column.format === "text" || column.format === "long-text").map((column) => column.key),
    filters: deriveFilters(columns, flatRows),
    sorts,
    defaultSortId: newestDate ? `${newestDate.key}:desc` : "",
  };
}
