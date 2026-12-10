import { useMemo, useState } from "react";

import { type ListPageConfig } from "./list-page-types";
import { createDefaultQuery, findMatchingRowIndexes, getPageCount, getPageRows, type ListQuery } from "./list-page-query";
import { type TableRow } from "./table-columns";

export type ListQueryChange = Partial<Pick<ListQuery, "search" | "sort">> & { filters?: Record<string, string[]> };

export function useListPageQuery<Row extends TableRow>(rows: Row[], config: ListPageConfig, initialQuery?: ListQuery) {
  const [query, setQuery] = useState<ListQuery>(() => initialQuery ?? createDefaultQuery(config));

  // Positions in `rows`, so a row object that appears twice is still two rows.
  const matchingIndexes = useMemo(() => findMatchingRowIndexes(rows, query, config), [rows, query, config]);
  const pageCount = getPageCount(matchingIndexes.length);
  const page = Math.min(query.page, pageCount);
  const pageIndexes = useMemo(() => getPageRows(matchingIndexes, page), [matchingIndexes, page]);

  // A new search, filter or sort sends the merchant back to page one.
  function updateQuery(change: ListQueryChange): void {
    setQuery((current) => ({ ...current, ...change, page: 1 }));
  }

  function replaceQuery(nextQuery: ListQuery): void {
    setQuery({ ...nextQuery, page: 1 });
  }

  function goToPage(nextPage: number): void {
    setQuery((current) => ({ ...current, page: nextPage }));
  }

  function setFilter(filterKey: string, values: string[]): void {
    setQuery((current) => ({ ...current, filters: { ...current.filters, [filterKey]: values }, page: 1 }));
  }

  function clearAll(): void {
    setQuery((current) => ({ ...current, search: "", filters: {}, page: 1 }));
  }

  return { query, page, pageCount, pageIndexes, matchingCount: matchingIndexes.length, updateQuery, setFilter, replaceQuery, goToPage, clearAll };
}
