"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useWcEvent } from "@/registry/extend-shopify/hooks/use-wc";

import { formatCellText, formatStatusLabel, isCellEmpty, toSentenceCase } from "./format-cell-value";
import {
  getHeaderFormat,
  getListSlot,
  readCellValue,
  type BadgeTone,
  type TableColumn,
  type TableRow,
} from "./table-columns";

const PAGE_SIZE = 25;
const LOADING_ROW_COUNT = 10;
const NEUTRAL_TONE: BadgeTone = "neutral";

export type ListPageTableProps = {
  columns: TableColumn[];
  rows: TableRow[];
  /** The plural name of what the rows are, in lowercase, like "orders". It words the loading and empty states. */
  resourceName: string;
  isLoading?: boolean;
  /** Replaces the default empty state. The cause and the next step belong in it. */
  emptyState?: ReactNode;
};

function getStatusTone(column: TableColumn, row: TableRow): BadgeTone {
  const value = String(readCellValue(row, column.key));
  return column.statusTones?.[value] ?? NEUTRAL_TONE;
}

// Text truncates on purpose (DES-12), and the full text stays on hover and for screen readers.
function Cell({ column, row }: { column: TableColumn; row: TableRow }) {
  const text = formatCellText(column, row);
  if (column.format === "status" && !isCellEmpty(column, row)) {
    return <s-badge tone={getStatusTone(column, row)}>{formatStatusLabel(readCellValue(row, column.key))}</s-badge>;
  }
  if (column.format === "text" || column.format === "long-text") {
    return (
      <div className="max-w-md truncate" title={text}>
        {text}
      </div>
    );
  }
  return <>{text}</>;
}

function LoadingRows({ columnCount }: { columnCount: number }) {
  return Array.from({ length: LOADING_ROW_COUNT }, (_, rowIndex) => (
    <s-table-row key={rowIndex}>
      {Array.from({ length: columnCount }, (_, cellIndex) => (
        <s-table-cell key={cellIndex}>{" "}</s-table-cell>
      ))}
    </s-table-row>
  ));
}

// s-table `loading` only dims its rows, so the spinner and its visible text are ours.
function LoadingOverlay({ resourceName }: { resourceName: string }) {
  return (
    <div role="status" className="absolute inset-x-0 top-0 z-10 flex items-center justify-center gap-2 pt-24">
      <s-spinner size="base" accessibilityLabel={`Loading ${resourceName}`} />
      <s-text>{`Loading ${resourceName}`}</s-text>
    </div>
  );
}

export function ListPageTable({ columns, rows, resourceName, isLoading = false, emptyState }: ListPageTableProps) {
  const [page, setPage] = useState(1);
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  useWcEvent(tableRef, "nextpage", () => setPage((current) => Math.min(current + 1, pageCount)));
  useWcEvent(tableRef, "previouspage", () => setPage((current) => Math.max(current - 1, 1)));

  // New rows start on the first page, as a new search does (WRD-26).
  useEffect(() => {
    setPage(1);
  }, [rows]);

  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = rows.slice(pageStart, pageStart + PAGE_SIZE);
  const isNothingYet = !isLoading && rows.length === 0;

  return (
    <s-section padding={isNothingYet ? "base" : "none"} accessibilityLabel={toSentenceCase(resourceName)}>
      {isNothingYet ? (
        (emptyState ?? <s-empty-state heading={`No ${resourceName} yet`} />)
      ) : (
        <div className="relative">
          {isLoading && <LoadingOverlay resourceName={resourceName} />}
          <s-table
            ref={tableRef}
            paginate={pageCount > 1}
            loading={isLoading}
            hasPreviousPage={page > 1}
            hasNextPage={page < pageCount}
          >
            <s-table-header-row>
              {columns.map((column, index) => (
                <s-table-header
                  key={column.key}
                  listSlot={getListSlot(columns, index)}
                  format={getHeaderFormat(column.format)}
                >
                  {column.label}
                </s-table-header>
              ))}
            </s-table-header-row>
            <s-table-body>
              {isLoading && <LoadingRows columnCount={columns.length} />}
              {!isLoading &&
                pageRows.map((row, rowIndex) => (
                  <s-table-row key={pageStart + rowIndex}>
                    {columns.map((column) => (
                      <s-table-cell key={column.key}>
                        <Cell column={column} row={row} />
                      </s-table-cell>
                    ))}
                  </s-table-row>
                ))}
            </s-table-body>
          </s-table>
        </div>
      )}
    </s-section>
  );
}
