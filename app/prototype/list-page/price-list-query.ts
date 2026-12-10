import { useMemo, useState } from "react";

import {
  type ListState,
  type PriceList,
  type PriceListStatus,
} from "./sample-data";

export type SortKey = "updated-desc" | "name-asc" | "name-desc" | "customers-desc";

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "updated-desc", label: "Recently updated" },
  { key: "name-asc", label: "Name, A to Z" },
  { key: "name-desc", label: "Name, Z to A" },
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

const DEFAULT_QUERY: PriceListQuery = {
  search: "",
  statuses: [],
  currencies: [],
  sort: "updated-desc",
  page: 1,
};

// The no-matches state opens with a filter pair no sample row satisfies.
function getInitialQuery(state: ListState): PriceListQuery {
  if (state === "no-matches") {
    return { ...DEFAULT_QUERY, statuses: ["scheduled"], currencies: ["AUD"] };
  }
  return DEFAULT_QUERY;
}

export function hasActiveFilters(query: PriceListQuery): boolean {
  return (
    query.search.trim() !== "" ||
    query.statuses.length > 0 ||
    query.currencies.length > 0
  );
}

function compareRows(sort: SortKey): (a: PriceList, b: PriceList) => number {
  if (sort === "name-asc") return (a, b) => a.name.localeCompare(b.name);
  if (sort === "name-desc") return (a, b) => b.name.localeCompare(a.name);
  if (sort === "customers-desc") {
    return (a, b) => (b.customers ?? -1) - (a.customers ?? -1);
  }
  return (a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
}

export function applyQuery(
  rows: PriceList[],
  query: PriceListQuery,
): PriceList[] {
  const search = query.search.trim().toLowerCase();
  return rows
    .filter((row) => !search || row.name.toLowerCase().includes(search))
    .filter(
      (row) => query.statuses.length === 0 || query.statuses.includes(row.status),
    )
    .filter(
      (row) =>
        query.currencies.length === 0 ||
        (row.currency !== null && query.currencies.includes(row.currency)),
    )
    .sort(compareRows(query.sort));
}

export function countByStatus(rows: PriceList[]): Record<PriceListStatus, number> {
  const counts: Record<PriceListStatus, number> = {
    active: 0,
    draft: 0,
    scheduled: 0,
  };
  rows.forEach((row) => {
    counts[row.status] += 1;
  });
  return counts;
}

export function usePriceListQuery(state: ListState, rows: PriceList[]) {
  const [query, setQuery] = useState<PriceListQuery>(() =>
    getInitialQuery(state),
  );

  const matchingRows = useMemo(() => applyQuery(rows, query), [rows, query]);
  const pageCount = Math.max(1, Math.ceil(matchingRows.length / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  const pageRows = matchingRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Changing search, filters or sort sends the merchant back to page one.
  function updateQuery(change: Partial<Omit<PriceListQuery, "page">>) {
    setQuery((current) => ({ ...current, ...change, page: 1 }));
  }

  function goToPage(nextPage: number) {
    setQuery((current) => ({ ...current, page: nextPage }));
  }

  function clearFilters() {
    setQuery((current) => ({
      ...current,
      search: "",
      statuses: [],
      currencies: [],
      page: 1,
    }));
  }

  return {
    query,
    page,
    pageCount,
    pageRows,
    matchingRows,
    updateQuery,
    goToPage,
    clearFilters,
  };
}

export type ListPageVariantProps = {
  state: ListState;
  rows: PriceList[];
  list: ReturnType<typeof usePriceListQuery>;
};
