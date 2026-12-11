import { formatStatusLabel, formatText } from "./format-cell-value";
import { type ListFilter, type ListPageConfig, type SortOption } from "./list-page-types";
import {
  isEmptyValue,
  isMoneyValue,
  readCellValue,
  type TableColumn,
  type TableRow,
} from "./table-columns";

export const PAGE_SIZE = 10;

export type ListQuery = {
  search: string;
  /** The chosen values of each filter, by filter key. A filter with no entry is not applied. */
  filters: Record<string, string[]>;
  sort: string;
  page: number;
};

export type FilterOption = { value: string; label: string };

export function createDefaultQuery(config: ListPageConfig): ListQuery {
  return { search: "", filters: {}, sort: config.defaultSortId, page: 1 };
}

export function getFilterValues(query: ListQuery, filterKey: string): string[] {
  return Object.hasOwn(query.filters, filterKey) ? query.filters[filterKey] : [];
}

export function hasActiveFilters(query: ListQuery): boolean {
  return Object.values(query.filters).some((values) => values.length > 0);
}

export function isSortId(config: ListPageConfig, value: string): boolean {
  return config.sorts.some((option) => option.id === value);
}

function getSearchText(row: TableRow, searchKeys: readonly string[]): string {
  return searchKeys
    .map((key) => readCellValue(row, key))
    .filter((value) => !isEmptyValue(value))
    .map(formatText)
    .join("\n")
    .toLowerCase();
}

function matchesFilter(row: TableRow, filter: ListFilter, values: readonly string[]): boolean {
  if (values.length === 0) return true;
  const value = readCellValue(row, filter.key);
  return typeof value === "string" && values.includes(value);
}

// Numbers sort as numbers, dates as moments, money by its amount and lists by their length. Empty values go last either way.
function getSortValue(column: TableColumn, row: TableRow): number | string | null {
  const value = readCellValue(row, column.key);
  if (isEmptyValue(value)) return null;
  if (column.format === "count") return Array.isArray(value) ? value.length : null;
  if (column.format === "date") {
    const time = typeof value === "string" ? Date.parse(value) : Number.NaN;
    return Number.isNaN(time) ? null : time;
  }
  if (column.format === "number" || column.format === "money") {
    const amount = Number(isMoneyValue(value) ? value.amount : value);
    return Number.isNaN(amount) ? null : amount;
  }
  return formatText(value);
}

function compareValues(first: number | string, second: number | string): number {
  if (typeof first === "number" && typeof second === "number") return first - second;
  return String(first).localeCompare(String(second));
}

function sortRowIndexes(
  rows: readonly TableRow[],
  indexes: number[],
  option: SortOption | undefined,
  config: ListPageConfig,
): number[] {
  const column = config.columns.find((candidate) => candidate.key === option?.key);
  if (!option || !column) return indexes;
  const direction = option.direction === "asc" ? 1 : -1;
  return [...indexes].sort((firstIndex, secondIndex) => {
    const firstValue = getSortValue(column, rows[firstIndex]);
    const secondValue = getSortValue(column, rows[secondIndex]);
    if (firstValue === null || secondValue === null) {
      return firstValue === secondValue ? 0 : firstValue === null ? 1 : -1;
    }
    return compareValues(firstValue, secondValue) * direction;
  });
}

/**
 * The positions in `rows` of the rows the query shows, in the order it shows them.
 * Positions, not row objects, so the same object listed twice stays two rows.
 */
export function findMatchingRowIndexes(rows: readonly TableRow[], query: ListQuery, config: ListPageConfig): number[] {
  const search = query.search.trim().toLowerCase();
  const matching = rows.flatMap((row, index) => {
    const isSearchMatch = !search || getSearchText(row, config.searchKeys).includes(search);
    const isFilterMatch = config.filters.every((filter) => matchesFilter(row, filter, getFilterValues(query, filter.key)));
    return isSearchMatch && isFilterMatch ? [index] : [];
  });
  return sortRowIndexes(rows, matching, config.sorts.find((option) => option.id === query.sort), config);
}

export function applyQuery<Row extends TableRow>(rows: Row[], query: ListQuery, config: ListPageConfig): Row[] {
  return findMatchingRowIndexes(rows, query, config).map((index) => rows[index]);
}

export function getPageCount(matchingCount: number): number {
  return Math.max(1, Math.ceil(matchingCount / PAGE_SIZE));
}

export function getPageRows<Row>(matchingRows: Row[], page: number): Row[] {
  const safePage = Math.min(Math.max(page, 1), getPageCount(matchingRows.length));
  return matchingRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
}

function getDistinctStrings(rows: readonly TableRow[], key: string): string[] {
  const values = rows.map((row) => readCellValue(row, key)).filter((value): value is string => typeof value === "string" && value !== "");
  return Array.from(new Set(values));
}

/** A status filter lists every status the column knows, even one no row has yet. A currency filter lists the codes in the rows. */
export function getFilterOptions(filter: ListFilter, config: ListPageConfig, rows: readonly TableRow[]): FilterOption[] {
  if (filter.kind === "currency") {
    return getDistinctStrings(rows, filter.key)
      .sort()
      .map((code) => ({ value: code, label: code }));
  }
  const column = config.columns.find((candidate) => candidate.key === filter.key);
  const values = column?.statusTones ? Object.keys(column.statusTones) : getDistinctStrings(rows, filter.key);
  return values.map((value) => ({ value, label: formatStatusLabel(value) }));
}

/** The text of a filter chip, like "Status: active, draft" or "Currency: USD". */
export function describeFilterChip(filter: ListFilter, values: readonly string[]): string {
  const shown = filter.kind === "status" ? values.map((value) => formatStatusLabel(value).toLowerCase()) : values;
  return `${filter.label}: ${shown.join(", ")}`;
}
