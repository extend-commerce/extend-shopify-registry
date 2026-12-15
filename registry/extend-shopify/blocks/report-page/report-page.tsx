"use client";

import { useEffect, useMemo, useState } from "react";

import { buildBreakdownCsv, sortBreakdownRows } from "./breakdown";
import { MetricCards } from "./report-metrics";
import { getReportView, type PriceListReport } from "./report-model";
import { BreakdownTable } from "./report-breakdown";
import { RangeField } from "./report-range-field";
import { toRangeKey, type ReportRange } from "./report-range";
import { BreakdownFailed, EmptyRange, FooterHelp, LoadingReport, ReportFailed, StaleRangeBanner } from "./report-page-states";

export type ReportPageProps = {
  /** The range the app is showing. Keep it in the URL so a refresh stays on it. */
  range: ReportRange;
  onRangeChange: (range: ReportRange) => void;
  /**
   * Null on the first load and when the whole report failed.
   * While a newer range loads, pass the previous report so those numbers stay.
   */
  report: PriceListReport | null;
  isLoading?: boolean;
  /** The latest request failed. When a report is still on screen, those numbers stay and a banner says why. */
  hasFailed?: boolean;
  /** Ask for the same report again. Every Retry button on the page calls this. */
  onRetry: () => void;
  /** Called with the breakdown as CSV, every row in the current sort, plus the totals line. */
  onExport: (csv: string) => void;
  /** Where the Home breadcrumb goes. */
  backHref: string;
  learnMoreHref?: string;
};

export function ReportPage({
  range,
  onRangeChange,
  report,
  isLoading = false,
  hasFailed = false,
  onRetry,
  onExport,
  backHref,
  learnMoreHref,
}: ReportPageProps) {
  const view = getReportView({ report, isLoading, hasFailed });
  const rangeKey = toRangeKey(range);
  const [sortId, setSortId] = useState(report?.defaultSortId ?? "");
  const [page, setPage] = useState(1);
  const activeSortId = report && report.sorts.some((option) => option.id === sortId) ? sortId : (report?.defaultSortId ?? "");

  useEffect(() => {
    setPage(1);
  }, [rangeKey]);

  const sortedRows = useMemo(() => {
    if (!report?.rows) return [];
    return sortBreakdownRows(report.rows, report.columns, report.sorts, activeSortId);
  }, [report, activeSortId]);

  function exportCsv(): void {
    if (!report?.rows) return;
    onExport(buildBreakdownCsv(report.columns, sortedRows));
  }

  return (
    <s-page heading="Price list report" inlineSize="large">
      <s-link slot="breadcrumb-actions" href={backHref}>
        Home
      </s-link>
      {sortedRows.length > 0 && (
        <s-button slot="secondary-actions" variant="secondary" onClick={exportCsv}>
          Export report
        </s-button>
      )}

      <s-section accessibilityLabel="Range">
        <RangeField range={range} isUpdating={view.isUpdating} onRangeChange={onRangeChange} />
      </s-section>

      {view.showStaleBanner && <StaleRangeBanner onRetry={onRetry} />}
      {view.kind === "loading" && <LoadingReport />}
      {view.kind === "failed" && <ReportFailed onRetry={onRetry} />}
      {view.kind === "empty" && <EmptyRange range={range} onShowWiderRange={() => onRangeChange({ preset: "90" })} />}
      {(view.kind === "ready" || view.kind === "breakdown-failed") && report && (
        <s-stack gap="base">
          <MetricCards metrics={report.metrics} />
          {view.kind === "breakdown-failed" && !view.showStaleBanner && <BreakdownFailed onRetry={onRetry} />}
        </s-stack>
      )}
      {view.kind === "ready" && report?.rows && (
        <s-section heading="By price list" padding="none">
          <BreakdownTable
            columns={report.columns}
            rows={sortedRows}
            sorts={report.sorts}
            sortId={activeSortId}
            page={page}
            isUpdating={view.isUpdating}
            onSortChange={(nextSortId) => {
              setSortId(nextSortId);
              setPage(1);
            }}
            onPageChange={setPage}
          />
        </s-section>
      )}
      {learnMoreHref && <FooterHelp learnMoreHref={learnMoreHref} />}
    </s-page>
  );
}
