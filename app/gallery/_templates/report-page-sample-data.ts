import { type TableColumn, type TableRow } from "@/registry/extend-shopify/blocks/list-page/table-columns";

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

function reportFromRows(rows: TableRow[], columns: TableColumn[] = REPORT_COLUMNS): PriceListReport {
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

const WORST_CASE_NAMES: readonly string[] = [
  "Standard wholesale",
  LONG_NAME,
  "Euro wholesale",
  "Distributor tier one",
  "Distributor tier two",
  "Summer retail",
  "Holiday retail",
  "Contract pricing, Acme Marine",
  "Staff pricing",
  "Loyalty members",
  "Regional partners, Gulf",
  "Regional partners, Nordics",
  "Outlet pricing",
  "Clearance pricing",
  "Marketplace pricing",
  "Education discount",
  "Hospitality group rates",
  "Non-profit pricing",
  "Pre-order pricing",
  "Trade show offer",
  "Wholesale, Canada",
  "Wholesale, Australia",
  "Press and creators",
  "Franchise pricing",
  "Back to school",
];

const WORST_CASE_ORDERS: readonly number[] = [
  412, 87, 240, 66, 31, 158, 203, 12, 9, 134, 48, 52, 77, 0, 29, 18, 24, 6, 3, 14, 41, 36, 2, 61, 17,
];

function worstCaseReport(): PriceListReport {
  const rows: TableRow[] = WORST_CASE_NAMES.map((name, index) => ({
    id: `worst-${index}`,
    name,
    customers: index === 1 ? 1_000_000 : 3 + ((index * 7) % 23),
    orders: WORST_CASE_ORDERS[index] ?? 0,
  }));
  const columns = REPORT_COLUMNS.map((column) => (column.key === "name" ? { ...column, label: LONG_COLUMN } : column));
  const report = reportFromRows(rows, columns);
  const orders = rows.reduce((total, row) => total + (typeof row.orders === "number" ? row.orders : 0), 0);
  return {
    ...report,
    metrics: [
      ...report.metrics.map((metric) => ({ ...metric, previousValue: metric.value / 1.04 })),
      { id: "orders", label: "Orders", value: orders, format: "count", previousValue: orders * 0.82, goodDirection: "up" },
      // The first period of tracking: nothing to compare with, so no badge.
      { id: "share", label: "Share of orders on a price list", value: 31, format: "rate", goodDirection: "up" },
      { id: "cancelled", label: "Cancelled orders", value: 18, format: "count", previousValue: 27, goodDirection: "down" },
      { id: "refunded", label: "Refunded orders", value: 9, format: "count", previousValue: 4, goodDirection: "down" },
    ],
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
