import { type SortOption } from "../list-page/list-page-types";
import { type TableColumn, type TableRow } from "../list-page/table-columns";

import { type ReportMetric } from "./metric-change";

export type PriceListReport = {
  metrics: ReportMetric[];
  columns: TableColumn[];
  /** Null when the totals loaded and the breakdown did not. */
  rows: TableRow[] | null;
  sorts: SortOption[];
  defaultSortId: string;
};

export type ReportViewKind = "loading" | "failed" | "empty" | "breakdown-failed" | "ready";

export type ReportView = {
  kind: ReportViewKind;
  /** The previous numbers stay on screen while a newer range loads. */
  isUpdating: boolean;
  /** The latest range failed and the previous numbers are still here. */
  showStaleBanner: boolean;
};

export function getReportView(options: {
  report: PriceListReport | null;
  isLoading?: boolean;
  hasFailed?: boolean;
}): ReportView {
  const { report, isLoading = false, hasFailed = false } = options;
  // No report and no failure is a request that has not started or has not answered. Never call that a failure.
  if (report === null) return { kind: hasFailed && !isLoading ? "failed" : "loading", isUpdating: false, showStaleBanner: false };

  const kind = report.rows === null ? "breakdown-failed" : report.rows.length === 0 ? "empty" : "ready";
  if (isLoading) return { kind, isUpdating: true, showStaleBanner: false };
  if (hasFailed) return { kind, isUpdating: false, showStaleBanner: true };
  return { kind, isUpdating: false, showStaleBanner: false };
}
