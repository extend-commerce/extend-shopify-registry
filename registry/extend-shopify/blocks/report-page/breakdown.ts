import { formatCellText, formatNumber, isCellEmpty, isIsoDate } from "../list-page/format-cell-value";
import { applyQuery } from "../list-page/list-page-query";
import { type ListPageConfig, type SortOption } from "../list-page/list-page-types";
import { isDecimalString, isMoneyValue, readCellValue, type TableColumn, type TableRow } from "../list-page/table-columns";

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

// A spreadsheet runs a text cell that starts with one of these as a formula.
const FORMULA_START = /^[=+\-@\t\r]/;

function quoteCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

/** Text from the app, or a label. A leading apostrophe keeps a spreadsheet from running it as a formula. */
function escapeCsvText(value: string): string {
  return quoteCsvField(FORMULA_START.test(value) ? `'${value}` : value);
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

/** A day stays as it is. A date-time becomes the day it falls on in the viewer's time zone, as the table shows it. */
function toCsvDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

function readRawNumber(column: TableColumn, row: TableRow): string | null {
  const value = readCellValue(row, column.key);
  if (column.format === "count" && Array.isArray(value)) return String(value.length);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function readRawMoney(column: TableColumn, row: TableRow): string | null {
  const value = readCellValue(row, column.key);
  const amount = isMoneyValue(value) ? value.amount : value;
  if (typeof amount === "number" && Number.isFinite(amount)) return String(amount);
  return isDecimalString(amount) ? amount : null;
}

function readRawDate(column: TableColumn, row: TableRow): string | null {
  const value = readCellValue(row, column.key);
  return isIsoDate(value) ? toCsvDate(value) : null;
}

/** Numbers, money and dates go out as a spreadsheet reads them. Everything else is text. */
function readCsvCell(column: TableColumn, row: TableRow): string {
  if (!isCellEmpty(column, row)) {
    if (column.format === "number" || column.format === "count") {
      const raw = readRawNumber(column, row);
      if (raw !== null) return quoteCsvField(raw);
    }
    if (column.format === "money") {
      const raw = readRawMoney(column, row);
      if (raw !== null) return quoteCsvField(raw);
    }
    if (column.format === "date") {
      const raw = readRawDate(column, row);
      if (raw !== null) return quoteCsvField(raw);
    }
  }
  return escapeCsvText(formatCellText(column, row));
}

function readCsvTotal(column: TableColumn, rows: readonly TableRow[], index: number): string {
  if (index === 0) return "Total";
  const sum = sumNumericColumn(rows, column);
  return sum === null ? "" : String(sum);
}

/** Every row, in the current sort, plus a totals line. The totals add up the same numbers as the table's total row. */
export function buildBreakdownCsv(columns: readonly TableColumn[], rows: readonly TableRow[]): string {
  const header = columns.map((column) => escapeCsvText(column.label)).join(",");
  const body = rows.map((row) => columns.map((column) => readCsvCell(column, row)).join(","));
  const totals = columns.map((column, index) => readCsvTotal(column, rows, index)).join(",");
  return [header, ...body, totals].join("\n");
}
