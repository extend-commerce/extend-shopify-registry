export const CSV_FILE_ACCEPT = ".csv,text/csv";

/** 15 megabytes. The drop zone has no size prop, so the page enforces this itself. */
export const MAX_IMPORT_FILE_BYTES = 15 * 1024 * 1024;

export const ROW_ERROR_PAGE_SIZE = 10;

const BYTES_PER_MEGABYTE = 1024 * 1024;
const FORMULA_START = /^[=+\-@]/;
const countFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export type FileRejectionReason = "wrong-type" | "too-large";

export type ChosenFile = {
  name: string;
  type: string;
  size: number;
};

export type ImportRowError = {
  rowNumber: number;
  problem: string;
  fix: string;
};

/**
 * The job lives on the server. This page only draws the latest view of it.
 * Leaving the page does not change the job: pass the same job back when the merchant returns.
 */
export type ImportJob =
  | { phase: "empty" }
  | { phase: "rejected"; reason: FileRejectionReason; fileName: string }
  | { phase: "ready"; fileName: string }
  | { phase: "uploading"; fileName: string }
  | { phase: "running"; fileName: string; done: number | null; total: number | null }
  | { phase: "progress-unavailable"; fileName: string }
  | { phase: "finished"; fileName: string; importedCount: number; rowErrors: ImportRowError[] }
  | { phase: "failed"; fileName: string };

export function isCsvFile(file: ChosenFile): boolean {
  return file.name.toLowerCase().endsWith(".csv") || file.type === "text/csv";
}

export function classifyChosenFile(file: ChosenFile, maxBytes: number): "ready" | FileRejectionReason {
  if (!isCsvFile(file)) return "wrong-type";
  if (file.size > maxBytes) return "too-large";
  return "ready";
}

export function formatCount(count: number): string {
  return countFormatter.format(count);
}

export function formatMegabytes(bytes: number): string {
  return countFormatter.format(Math.round((bytes / BYTES_PER_MEGABYTE) * 10) / 10);
}

export function formatPriceListCount(count: number): string {
  return `${formatCount(count)} ${count === 1 ? "price list" : "price lists"}`;
}

export function describeTooLargeFile(maxBytes: number): string {
  return `That file is too large. Choose a CSV under ${formatMegabytes(maxBytes)} megabytes.`;
}

export function describeImportProgress(done: number, total: number): string {
  return `${formatCount(done)} of ${formatCount(total)} price lists`;
}

export function describeCleanImportToast(importedCount: number): string {
  return `${formatPriceListCount(importedCount)} imported`;
}

export function describeFinishedHeading(importedCount: number, failedCount: number): string {
  if (failedCount > 0 && importedCount === 0) return "No price lists imported";
  return describeCleanImportToast(importedCount);
}

export function describeFailedRows(importedCount: number, failedCount: number): string {
  const rowWord = failedCount === 1 ? "row needs" : "rows need";
  const lead = `${formatCount(failedCount)} ${rowWord} a fix.`;
  if (importedCount === 0) return `${lead} Nothing was imported.`;
  const those = failedCount === 1 ? "that row" : "those rows";
  return `${lead} Nothing was imported for ${those}.`;
}

/** Both numbers are required. A missing total is an unknown length, not zero. */
export function hasKnownProgress(done: number | null, total: number | null): boolean {
  return done !== null && total !== null && total > 0 && done >= 0;
}

/**
 * s-progress ignores a value above max. The sentence beside the bar keeps the real counts.
 */
export function progressBarValue(done: number, total: number): number {
  return Math.min(Math.max(0, done), total);
}

export function getRowErrorPageCount(rowCount: number): number {
  return Math.max(1, Math.ceil(rowCount / ROW_ERROR_PAGE_SIZE));
}

export function clampRowErrorPage(page: number, rowCount: number): number {
  return Math.min(Math.max(1, page), getRowErrorPageCount(rowCount));
}

export function getRowErrorPage(rowErrors: readonly ImportRowError[], page: number): ImportRowError[] {
  const current = clampRowErrorPage(page, rowErrors.length);
  const start = (current - 1) * ROW_ERROR_PAGE_SIZE;
  return rowErrors.slice(start, start + ROW_ERROR_PAGE_SIZE);
}

/**
 * A spreadsheet runs a cell that starts with =, +, - or @. A leading apostrophe makes it text.
 * The apostrophe is inside quotes so the file still parses as one cell.
 */
export function escapeCsvCell(value: string): string {
  const startsLikeFormula = FORMULA_START.test(value);
  const neutralised = startsLikeFormula ? `'${value}` : value;
  if (!startsLikeFormula && !/["\r\n,]/.test(neutralised)) return neutralised;
  return `"${neutralised.replaceAll('"', '""')}"`;
}

export function buildRowErrorsCsv(rowErrors: readonly ImportRowError[]): string {
  const header = ["Row", "Problem", "Fix"].map(escapeCsvCell).join(",");
  const lines = rowErrors.map((rowError) =>
    [String(rowError.rowNumber), rowError.problem, rowError.fix].map(escapeCsvCell).join(","),
  );
  return [header, ...lines].join("\n");
}
