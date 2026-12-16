"use client";

import { useRef } from "react";

import { useWcEvent } from "@/registry/extend-shopify/hooks/use-wc";
import { DataCell } from "../list-page/list-page-cells";
import { formatCellText } from "../list-page/format-cell-value";
import { SortMenu } from "../list-page/list-page-controls";
import { getPageCount, getPageRows } from "../list-page/list-page-query";
import { type SortOption } from "../list-page/list-page-types";
import { getHeaderFormat, getListSlot, type TableColumn, type TableRow } from "../list-page/table-columns";

import { listColumnTotals } from "./breakdown";

// A long name wraps so it can be read in full. The list page truncates it, because a list row is one line.
function BreakdownCell({ column, row }: { column: TableColumn; row: TableRow }) {
  if (column.format === "status") return <DataCell column={column} row={row} isPrimary={false} />;
  return <>{formatCellText(column, row)}</>;
}

// The total row is part of the table, so it lines up with its columns and stays on every page.
function TotalCell({ value }: { value: string | undefined }) {
  if (value === undefined) return null;
  return <s-text type="strong">{value}</s-text>;
}

export function BreakdownTable({
  columns,
  rows,
  sorts,
  sortId,
  page,
  isUpdating,
  onSortChange,
  onPageChange,
}: {
  columns: TableColumn[];
  rows: TableRow[];
  sorts: SortOption[];
  sortId: string;
  page: number;
  isUpdating: boolean;
  onSortChange: (sortId: string) => void;
  onPageChange: (page: number) => void;
}) {
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  const pageCount = getPageCount(rows.length);
  const safePage = Math.min(Math.max(page, 1), pageCount);
  const pageRows = getPageRows(rows, safePage);
  const totals = listColumnTotals(columns, rows);
  const totalsByKey = new Map(totals.map((total) => [total.key, total.value]));

  useWcEvent(tableRef, "nextpage", () => onPageChange(safePage + 1));
  useWcEvent(tableRef, "previouspage", () => onPageChange(safePage - 1));

  return (
    <s-table
      ref={tableRef}
      loading={isUpdating}
      paginate={pageCount > 1}
      hasPreviousPage={safePage > 1}
      hasNextPage={safePage < pageCount}
    >
      <s-stack slot="filters" direction="inline" justifyContent="end">
        <SortMenu sorts={sorts} sortId={sortId} onChange={onSortChange} />
      </s-stack>
      <s-table-header-row>
        {columns.map((column, index) => (
          <s-table-header key={column.key} listSlot={getListSlot(columns, index)} format={getHeaderFormat(column.format)}>
            {column.label}
          </s-table-header>
        ))}
      </s-table-header-row>
      <s-table-body>
        {pageRows.map((row, rowIndex) => {
          const id = typeof row.id === "string" || typeof row.id === "number" ? String(row.id) : String(rowIndex);
          return (
            <s-table-row key={id}>
              {columns.map((column) => (
                <s-table-cell key={column.key}>
                  <BreakdownCell column={column} row={row} />
                </s-table-cell>
              ))}
            </s-table-row>
          );
        })}
        <s-table-row>
          {columns.map((column, index) => (
            <s-table-cell key={column.key}>
              <TotalCell value={index === 0 ? "Total" : totalsByKey.get(column.key)} />
            </s-table-cell>
          ))}
        </s-table-row>
      </s-table-body>
    </s-table>
  );
}
