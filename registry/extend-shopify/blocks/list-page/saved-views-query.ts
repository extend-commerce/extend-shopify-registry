import { DEFAULT_QUERY, type PriceListQuery } from "./price-list-query";

export type SavedViewParameters = Omit<PriceListQuery, "page">;

export type SavedView = {
  id: string;
  name: string;
  parameters: SavedViewParameters;
};

export const ALL_VIEW_ID = "all";
export const CUSTOM_VIEW_ID = "custom";

export const ALL_VIEW_PARAMETERS: SavedViewParameters = {
  search: DEFAULT_QUERY.search,
  statuses: DEFAULT_QUERY.statuses,
  currencies: DEFAULT_QUERY.currencies,
  sort: DEFAULT_QUERY.sort,
};

// A saved view keeps stable query values only: never a page, a cursor or a label.
export function toViewParameters(query: PriceListQuery): SavedViewParameters {
  return { search: query.search, statuses: query.statuses, currencies: query.currencies, sort: query.sort };
}

function hasSameItems(first: string[], second: string[]): boolean {
  return first.length === second.length && first.every((item) => second.includes(item));
}

function hasSameParameters(first: SavedViewParameters, second: SavedViewParameters): boolean {
  return (
    first.search.trim() === second.search.trim() &&
    first.sort === second.sort &&
    hasSameItems(first.statuses, second.statuses) &&
    hasSameItems(first.currencies, second.currencies)
  );
}

// Changing a filter leaves the saved view, so the picker shows "Custom" until the query matches a view again.
export function getSelectedViewId(query: PriceListQuery, views: SavedView[]): string {
  const parameters = toViewParameters(query);
  if (hasSameParameters(parameters, ALL_VIEW_PARAMETERS)) return ALL_VIEW_ID;
  const matchingView = views.find((view) => hasSameParameters(parameters, view.parameters));
  return matchingView?.id ?? CUSTOM_VIEW_ID;
}

export function toViewQuery(parameters: SavedViewParameters): PriceListQuery {
  return { ...parameters, page: 1 };
}
