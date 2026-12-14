import { type TableColumn, type TableRow } from "@/registry/extend-shopify/blocks/list-page/table-columns";

import { type ReportMetric } from "@/registry/extend-shopify/blocks/report-page/metric-change";
import {
  DEFAULT_SORT_ID,
  getSampleReport,
  REPORT_COLUMNS,
  REPORT_SORTS,
} from "@/registry/extend-shopify/blocks/report-page/price-list-report";
import { type PriceListReport } from "@/registry/extend-shopify/blocks/report-page/report-model";
import { type ReportRange } from "@/registry/extend-shopify/blocks/report-page/report-range";

export type ReportPageScene = {
  range: ReportRange;
  report: PriceListReport | null;
  isLoading: boolean;
  hasFailed: boolean;
};

const LONG_NAME =
  "Standard wholesale for the northern territories, every channel, every season, and every regional partner on the same price list";

const LONG_COLUMN = "Price list name including the region, the channel and the season";

function sumCustomers(rows: readonly TableRow[]): number {
  return rows.reduce((total, row) => total + (typeof row.customers === "number" ? row.customers : 0), 0);
}

function reportFromRows(rows: TableRow[], columns: TableColumn[] = REPORT_COLUMNS, extraMetrics: ReportMetric[] = []): PriceListReport {
  const customers = sumCustomers(rows);
  return {
    metrics: [
      {
        id: "price-lists",
        label: "Price lists",
        value: rows.length,
        format: "count",
        previousValue: rows.length / 1.04,
        goodDirection: "up",
      },
      {
        id: "customers",
        label: "Customers on a list",
        value: customers,
        format: "count",
        previousValue: 50,
        goodDirection: "up",
      },
      ...extraMetrics,
    ],
    columns,
    rows,
    sorts: REPORT_SORTS,
    defaultSortId: DEFAULT_SORT_ID,
  };
}

export function getReportForRange(range: ReportRange): PriceListReport {
  if (range.preset === "7") {
    return reportFromRows([
      { id: "week-standard", name: "Standard wholesale", customers: 4, orders: 3 },
      { id: "week-euro", name: "Euro wholesale", customers: 5, orders: 2 },
    ]);
  }
  if (range.preset === "90") {
    return reportFromRows([
      { id: "quarter-standard", name: "Standard wholesale", customers: 20, orders: 14 },
      { id: "quarter-euro", name: "Euro wholesale", customers: 16, orders: 9 },
      { id: "quarter-summer", name: "Summer retail", customers: 12, orders: 6 },
    ]);
  }
  if (range.preset === "custom") {
    return reportFromRows([{ id: "custom-standard", name: "Standard wholesale", customers: 1, orders: 1 }]);
  }
  return getSampleReport();
}

function worstCaseReport(): PriceListReport {
  const rows: TableRow[] = Array.from({ length: 25 }, (_, index) => ({
    id: `worst-${index}`,
    name: index === 1 ? LONG_NAME : `Price list ${index + 1}`,
    customers: index === 1 ? 1_000_000 : index,
    orders: index === 2 ? 0 : index + 1,
  }));
  const columns = REPORT_COLUMNS.map((column) => (column.key === "name" ? { ...column, label: LONG_COLUMN } : column));
  const report = reportFromRows(rows, columns, [
    { id: "share", label: "Share of orders", value: 0, format: "rate", goodDirection: "down" },
  ]);
  return {
    ...report,
    metrics: report.metrics.map((metric) =>
      metric.format === "count" ? { ...metric, previousValue: metric.value / 1.04 } : metric,
    ),
  };
}

export function getReportPageScene(state: string): ReportPageScene {
  const range: ReportRange = { preset: "30" };
  if (state === "loading") return { range, report: null, isLoading: true, hasFailed: false };
  if (state === "failed") return { range, report: null, isLoading: false, hasFailed: true };
  if (state === "empty") return { range, report: { ...getSampleReport(), rows: [] }, isLoading: false, hasFailed: false };
  if (state === "breakdown-failed") return { range, report: { ...getSampleReport(), rows: null }, isLoading: false, hasFailed: false };
  if (state === "updating") return { range, report: getSampleReport(), isLoading: true, hasFailed: false };
  if (state === "worst-case") return { range, report: worstCaseReport(), isLoading: false, hasFailed: false };
  return { range, report: getSampleReport(), isLoading: false, hasFailed: false };
}
