import { type PriceList, type PriceListStatus } from "./price-list";

export type SortKey = "updated-desc" | "name-asc" | "name-desc" | "customers-desc";

export const SORT_OPTIONS: readonly { key: SortKey; label: string }[] = [
  { key: "updated-desc", label: "Recently updated" },
  { key: "name-asc", label: "Name, A–Z" },
  { key: "name-desc", label: "Name, Z–A" },
  { key: "customers-desc", label: "Most customers" },
];

export const PAGE_SIZE = 10;

export type PriceListQuery = {
  search: string;
  statuses: PriceListStatus[];
  currencies: string[];
  sort: SortKey;
  page: number;
};

export const DEFAULT_QUERY: PriceListQuery = {
  search: "",
  statuses: [],
  currencies: [],
  sort: "updated-desc",
  page: 1,
};

export function isSortKey(value: string): value is SortKey {
  return SORT_OPTIONS.some((option) => option.key === value);
}

export function hasActiveFilters(query: PriceListQuery): boolean {
  return query.statuses.length > 0 || query.currencies.length > 0;
}

function compareRows(sort: SortKey): (a: PriceList, b: PriceList) => number {
  if (sort === "name-asc") return (a, b) => a.name.localeCompare(b.name);
  if (sort === "name-desc") return (a, b) => b.name.localeCompare(a.name);
  if (sort === "customers-desc") {
    return (a, b) => (b.customers ?? -1) - (a.customers ?? -1);
  }
  return (a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
}

export function applyQuery(rows: PriceList[], query: PriceListQuery): PriceList[] {
  const search = query.search.trim().toLowerCase();
  return rows
    .filter((row) => !search || row.name.toLowerCase().includes(search))
    .filter((row) => query.statuses.length === 0 || query.statuses.includes(row.status))
    .filter(
      (row) =>
        query.currencies.length === 0 ||
        (row.currency !== null && query.currencies.includes(row.currency)),
    )
    .sort(compareRows(query.sort));
}

export function getPageCount(matchingCount: number): number {
  return Math.max(1, Math.ceil(matchingCount / PAGE_SIZE));
}

export function getPageRows(matchingRows: PriceList[], page: number): PriceList[] {
  const safePage = Math.min(Math.max(page, 1), getPageCount(matchingRows.length));
  return matchingRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
}

export function getCurrencyOptions(rows: PriceList[]): string[] {
  const currencies = rows.flatMap((row) => (row.currency === null ? [] : [row.currency]));
  return Array.from(new Set(currencies)).sort();
}
