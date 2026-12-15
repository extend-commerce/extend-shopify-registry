import { type SortOption } from "../list-page/list-page-types";
import { type TableColumn, type TableRow } from "../list-page/table-columns";

import { type ReportMetric } from "./metric-change";
import { type PriceListReport } from "./report-model";

export const REPORT_COLUMNS: TableColumn[] = [
  { key: "name", label: "Price list", format: "text" },
  { key: "customers", label: "Customers", format: "number" },
  { key: "orders", label: "Orders", format: "number" },
];

export const REPORT_SORTS: SortOption[] = [
  { id: "name-asc", label: "Name, A–Z", key: "name", direction: "asc" },
  { id: "name-desc", label: "Name, Z–A", key: "name", direction: "desc" },
  { id: "customers-desc", label: "Most customers", key: "customers", direction: "desc" },
  { id: "customers-asc", label: "Fewest customers", key: "customers", direction: "asc" },
  { id: "orders-desc", label: "Most orders", key: "orders", direction: "desc" },
  { id: "orders-asc", label: "Fewest orders", key: "orders", direction: "asc" },
];

export const DEFAULT_SORT_ID = "customers-desc";

const SAMPLE_ROWS: TableRow[] = [
  { id: "standard", name: "Standard wholesale", customers: 8, orders: 11 },
  { id: "euro", name: "Euro wholesale", customers: 7, orders: 10 },
  { id: "summer", name: "Summer retail", customers: 6, orders: 9 },
  { id: "holiday", name: "Holiday retail", customers: 5, orders: 8 },
  { id: "contract", name: "Contract pricing", customers: 4, orders: 7 },
  { id: "staff", name: "Staff pricing", customers: 4, orders: 6 },
  { id: "loyalty", name: "Loyalty pricing", customers: 3, orders: 5 },
  { id: "regional", name: "Regional partners", customers: 3, orders: 4 },
  { id: "outlet", name: "Outlet pricing", customers: 2, orders: 3 },
  { id: "clearance", name: "Clearance pricing", customers: 2, orders: 2 },
  { id: "distributor", name: "Distributor pricing", customers: 2, orders: 1 },
  { id: "marketplace", name: "Marketplace pricing", customers: 2, orders: 0 },
];

function sumKey(rows: readonly TableRow[], key: string): number {
  return rows.reduce((total, row) => total + (typeof row[key] === "number" ? row[key] : 0), 0);
}

const CUSTOMER_TOTAL = sumKey(SAMPLE_ROWS, "customers");

export const SAMPLE_METRICS: ReportMetric[] = [
  {
    id: "price-lists",
    label: "Price lists",
    value: SAMPLE_ROWS.length,
    format: "count",
    previousValue: SAMPLE_ROWS.length / 1.04,
    goodDirection: "up",
  },
  {
    id: "customers",
    label: "Customers on a list",
    value: CUSTOMER_TOTAL,
    format: "count",
    previousValue: 50,
    goodDirection: "up",
  },
];

export function getSampleReport(): PriceListReport {
  return {
    metrics: SAMPLE_METRICS,
    columns: REPORT_COLUMNS,
    rows: SAMPLE_ROWS,
    sorts: REPORT_SORTS,
    defaultSortId: DEFAULT_SORT_ID,
  };
}
