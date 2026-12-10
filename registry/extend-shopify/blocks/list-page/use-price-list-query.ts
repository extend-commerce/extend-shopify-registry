import { useMemo, useState } from "react";

import { type PriceList } from "./price-list";
import {
  DEFAULT_QUERY,
  applyQuery,
  getPageCount,
  getPageRows,
  type PriceListQuery,
} from "./price-list-query";

export type PriceListQueryChange = Partial<Omit<PriceListQuery, "page">>;

export function usePriceListQuery(rows: PriceList[], initialQuery: PriceListQuery = DEFAULT_QUERY) {
  const [query, setQuery] = useState<PriceListQuery>(initialQuery);

  const matchingRows = useMemo(() => applyQuery(rows, query), [rows, query]);
  const pageCount = getPageCount(matchingRows.length);
  const page = Math.min(query.page, pageCount);
  const pageRows = useMemo(() => getPageRows(matchingRows, page), [matchingRows, page]);

  // A new search, filter or sort sends the merchant back to page one.
  function updateQuery(change: PriceListQueryChange): void {
    setQuery((current) => ({ ...current, ...change, page: 1 }));
  }

  function replaceQuery(nextQuery: PriceListQuery): void {
    setQuery({ ...nextQuery, page: 1 });
  }

  function goToPage(nextPage: number): void {
    setQuery((current) => ({ ...current, page: nextPage }));
  }

  function clearAll(): void {
    setQuery((current) => ({ ...current, search: "", statuses: [], currencies: [], page: 1 }));
  }

  return { query, page, pageCount, pageRows, matchingRows, updateQuery, replaceQuery, goToPage, clearAll };
}
