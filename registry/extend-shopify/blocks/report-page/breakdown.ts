import { formatCellText, formatNumber } from "../list-page/format-cell-value";
import { applyQuery } from "../list-page/list-page-query";
import { type ListPageConfig, type SortOption } from "../list-page/list-page-types";
import { readCellValue, type TableColumn, type TableRow } from "../list-page/table-columns";

export type ColumnTotal = { key: string; label: string; value: string };

function toListConfig(columns: readonly TableColumn[], sorts: readonly SortOption[], sortId: string): ListPageConfig {
  return {
    resource: { singular: "price list", plural: "price lists" },
    columns: [...columns],
    searchKeys: [],
    filters: [],
    sorts: [...sorts],
    defaultSortId: sortId,
  };
}

/**
 * The list page's sorter is not exported. Calling it with no search and no filters is that sorter,
 * and exporting it would change the files the list page installs.
 */
export function sortBreakdownRows(
  rows: readonly TableRow[],
  columns: readonly TableColumn[],
  sorts: readonly SortOption[],
  sortId: string,
): TableRow[] {
  const config = toListConfig(columns, sorts, sortId);
  return applyQuery([...rows], { search: "", filters: {}, sort: sortId, page: 1 }, config);
}

export function sumNumericColumn(rows: readonly TableRow[], column: TableColumn): number | null {
  if (column.format !== "number" && column.format !== "count") return null;
  let sum = 0;
  for (const row of rows) {
    const value = readCellValue(row, column.key);
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    sum += value;
  }
  return sum;
}

export function listColumnTotals(columns: readonly TableColumn[], rows: readonly TableRow[]): ColumnTotal[] {
  return columns.flatMap((column) => {
    const sum = sumNumericColumn(rows, column);
    if (sum === null) return [];
    return [{ key: column.key, label: column.label, value: formatNumber(sum) }];
  });
}

function escapeCsvField(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function totalCell(column: TableColumn, rows: readonly TableRow[], index: number): string {
  if (index === 0) return "Total";
  const sum = sumNumericColumn(rows, column);
  return sum === null ? "" : formatNumber(sum);
}

/** Every row, in the current sort, plus a totals line. The totals use the same numbers as the footer. */
export function buildBreakdownCsv(columns: readonly TableColumn[], rows: readonly TableRow[]): string {
  const header = columns.map((column) => escapeCsvField(column.label)).join(",");
  const body = rows.map((row) => columns.map((column) => escapeCsvField(formatCellText(column, row))).join(","));
  const totals = columns.map((column, index) => escapeCsvField(totalCell(column, rows, index))).join(",");
  return [header, ...body, totals].join("\n");
}
