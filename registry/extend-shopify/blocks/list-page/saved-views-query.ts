import { type ListPageConfig } from "./list-page-types";
import { createDefaultQuery, type ListQuery } from "./list-page-query";

export type SavedViewParameters = Omit<ListQuery, "page">;

export type SavedView = {
  id: string;
  name: string;
  parameters: SavedViewParameters;
};

export const ALL_VIEW_ID = "all";
export const CUSTOM_VIEW_ID = "custom";

export function getAllViewParameters(config: ListPageConfig): SavedViewParameters {
  const { search, filters, sort } = createDefaultQuery(config);
  return { search, filters, sort };
}

// A saved view keeps stable query values only: never a page, a cursor or a label.
export function toViewParameters(query: ListQuery): SavedViewParameters {
  return { search: query.search, filters: query.filters, sort: query.sort };
}

function hasSameItems(first: string[], second: string[]): boolean {
  return first.length === second.length && first.every((item) => second.includes(item));
}

function getValues(filters: SavedViewParameters["filters"], key: string): string[] {
  return Object.hasOwn(filters, key) ? filters[key] : [];
}

function hasSameFilters(first: SavedViewParameters["filters"], second: SavedViewParameters["filters"]): boolean {
  const keys = new Set([...Object.keys(first), ...Object.keys(second)]);
  return [...keys].every((key) => hasSameItems(getValues(first, key), getValues(second, key)));
}

function hasSameParameters(first: SavedViewParameters, second: SavedViewParameters): boolean {
  return (
    first.search.trim() === second.search.trim() &&
    first.sort === second.sort &&
    hasSameFilters(first.filters, second.filters)
  );
}

// Changing a filter leaves the saved view, so the picker shows "Custom" until the query matches a view again.
export function getSelectedViewId(query: ListQuery, views: SavedView[], config: ListPageConfig): string {
  const parameters = toViewParameters(query);
  if (hasSameParameters(parameters, getAllViewParameters(config))) return ALL_VIEW_ID;
  const matchingView = views.find((view) => hasSameParameters(parameters, view.parameters));
  return matchingView?.id ?? CUSTOM_VIEW_ID;
}

export function toViewQuery(parameters: SavedViewParameters): ListQuery {
  return { ...parameters, page: 1 };
}
