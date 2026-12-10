export type PriceListStatus = "active" | "draft" | "scheduled";

export type PriceList = {
  id: string;
  name: string;
  status: PriceListStatus;
  customers: number | null;
  currency: string | null;
  updatedAt: string | null;
};

export const STATUS_LABELS: Record<PriceListStatus, string> = {
  active: "Active",
  draft: "Draft",
  scheduled: "Scheduled",
};

export const STATUSES: PriceListStatus[] = ["active", "draft", "scheduled"];
export const CURRENCIES = ["AUD", "CAD", "EUR", "GBP", "USD"];

export type ListState =
  | "data"
  | "loading"
  | "empty"
  | "no-matches"
  | "worst-case"
  | "one-row"
  | "1000-rows";

export const LIST_STATES: { key: ListState; label: string }[] = [
  { key: "data", label: "Data" },
  { key: "loading", label: "Loading" },
  { key: "empty", label: "Empty" },
  { key: "no-matches", label: "No matches" },
  { key: "worst-case", label: "Worst case" },
  { key: "one-row", label: "One row" },
  { key: "1000-rows", label: "1,000 rows" },
];

const SAMPLE_ROWS: Omit<PriceList, "id">[] = [
  { name: "Standard wholesale", status: "active", customers: 142, currency: "USD", updatedAt: "2026-12-08" },
  { name: "Volume tier 1", status: "active", customers: 87, currency: "USD", updatedAt: "2026-12-05" },
  { name: "Volume tier 2", status: "active", customers: 54, currency: "USD", updatedAt: "2026-12-05" },
  { name: "Volume tier 3", status: "active", customers: 21, currency: "USD", updatedAt: "2026-11-29" },
  { name: "Canada wholesale", status: "active", customers: 63, currency: "CAD", updatedAt: "2026-11-27" },
  { name: "Canada volume", status: "draft", customers: 0, currency: "CAD", updatedAt: "2026-11-24" },
  { name: "Europe wholesale", status: "active", customers: 118, currency: "EUR", updatedAt: "2026-11-20" },
  { name: "Europe distributors", status: "active", customers: 33, currency: "EUR", updatedAt: "2026-11-18" },
  { name: "United Kingdom wholesale", status: "active", customers: 46, currency: "GBP", updatedAt: "2026-11-12" },
  { name: "Holiday promotion", status: "scheduled", customers: 142, currency: "USD", updatedAt: "2026-11-10" },
  { name: "Spring preorder", status: "scheduled", customers: 76, currency: "USD", updatedAt: "2026-11-03" },
  { name: "Clearance", status: "draft", customers: 12, currency: "USD", updatedAt: "2026-10-30" },
  { name: "Australia wholesale", status: "active", customers: 29, currency: "AUD", updatedAt: "2026-10-22" },
  { name: "New customer trial", status: "draft", customers: 0, currency: "USD", updatedAt: "2026-10-19" },
  { name: "Distributor exclusive", status: "active", customers: 9, currency: "USD", updatedAt: "2026-10-11" },
  { name: "Retail partners", status: "active", customers: 201, currency: "USD", updatedAt: "2026-10-02" },
  { name: "Sample pricing", status: "draft", customers: 3, currency: "EUR", updatedAt: "2026-09-27" },
  { name: "Back to school", status: "scheduled", customers: 58, currency: "CAD", updatedAt: "2026-09-14" },
  { name: "Annual contract A", status: "active", customers: 14, currency: "USD", updatedAt: "2026-09-02" },
  { name: "Annual contract B", status: "active", customers: 11, currency: "GBP", updatedAt: "2026-08-21" },
  { name: "Trade show offer", status: "draft", customers: 0, currency: "USD", updatedAt: "2026-08-09" },
  { name: "Summer sale", status: "scheduled", customers: 95, currency: "EUR", updatedAt: "2026-07-30" },
  { name: "Pilot program", status: "draft", customers: 5, currency: "AUD", updatedAt: "2026-06-17" },
  { name: "Legacy wholesale", status: "active", customers: 38, currency: "USD", updatedAt: "2026-04-03" },
  { name: "Winter preorder", status: "scheduled", customers: 64, currency: "GBP", updatedAt: "2026-02-12" },
];

const LONG_NAME =
  "International distributor contract pricing for enterprise accounts with annual volume commitments and regional exceptions";
const UNBROKEN_NAME =
  "Wholesale_Tier_Two_Distributor_Pricing_Northern_Territories_Annual_Commitment_Revision_Seven_Final";

function withIds(rows: Omit<PriceList, "id">[]): PriceList[] {
  return rows.map((row, index) => ({ ...row, id: `price-list-${index + 1}` }));
}

export const SAMPLE_PRICE_LISTS: PriceList[] = withIds(SAMPLE_ROWS);

const WORST_CASE_PRICE_LISTS: PriceList[] = withIds([
  { name: LONG_NAME, status: "active", customers: 1234567, currency: "USD", updatedAt: "2026-12-08" },
  { name: UNBROKEN_NAME, status: "scheduled", customers: 0, currency: "EUR", updatedAt: "2026-12-01" },
  { name: "No customers or currency set", status: "draft", customers: null, currency: null, updatedAt: null },
  { name: "A", status: "draft", customers: 1, currency: "CAD", updatedAt: "2026-11-02" },
  { name: "Customers missing", status: "active", customers: null, currency: "GBP", updatedAt: "2026-10-15" },
  { name: `${LONG_NAME} (copy)`, status: "draft", customers: 99999, currency: "AUD", updatedAt: "2026-09-09" },
]);

function generateRows(count: number): PriceList[] {
  const rows = Array.from({ length: count }, (_, index) => {
    const base = SAMPLE_ROWS[index % SAMPLE_ROWS.length];
    const day = String((index % 27) + 1).padStart(2, "0");
    const month = String((Math.floor(index / 27) % 12) + 1).padStart(2, "0");
    return {
      ...base,
      name: `${base.name} ${index + 1}`,
      customers: ((base.customers ?? 0) + index) % 5000,
      updatedAt: `2026-${month}-${day}`,
    };
  });
  return withIds(rows);
}

export function getRowsForState(state: ListState): PriceList[] {
  if (state === "empty" || state === "loading") return [];
  if (state === "one-row") return SAMPLE_PRICE_LISTS.slice(0, 1);
  if (state === "worst-case") return WORST_CASE_PRICE_LISTS;
  if (state === "1000-rows") return generateRows(1000);
  return SAMPLE_PRICE_LISTS;
}
