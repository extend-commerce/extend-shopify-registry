import { applyQuery, createDefaultQuery, getFilterOptions, type ListQuery } from "@/registry/extend-shopify/blocks/list-page/list-page-query";
import { type ListPageConfig } from "@/registry/extend-shopify/blocks/list-page/list-page-types";
import { type TableRow } from "@/registry/extend-shopify/blocks/list-page/table-columns";

const NOTHING_MATCHES_THIS = "zzz no row has this";

function findFilterPairWithNoRows(config: ListPageConfig, rows: readonly TableRow[]): ListQuery | null {
  const base = createDefaultQuery(config);
  const options = config.filters.map((filter) => getFilterOptions(filter, config, rows));
  for (let first = 0; first < config.filters.length; first += 1) {
    for (let second = first + 1; second < config.filters.length; second += 1) {
      for (const firstOption of options[first]) {
        for (const secondOption of options[second]) {
          const query = {
            ...base,
            filters: { [config.filters[first].key]: [firstOption.value], [config.filters[second].key]: [secondOption.value] },
          };
          if (applyQuery([...rows], query, config).length === 0) return query;
        }
      }
    }
  }
  return null;
}

/**
 * A query that no row satisfies, so the preview can open on the no-matches state. It prefers two filters
 * that exclude each other, then a search nothing contains. Returns null when the page has neither.
 */
export function findNoMatchesQuery(config: ListPageConfig, rows: readonly TableRow[]): ListQuery | null {
  const filterQuery = findFilterPairWithNoRows(config, rows);
  if (filterQuery) return filterQuery;
  if (config.searchKeys.length === 0) return null;
  return { ...createDefaultQuery(config), search: NOTHING_MATCHES_THIS };
}
