import { describe, expect, it } from "vitest";

import { createDefaultQuery } from "./list-page-query";
import { PRICE_LIST_CONFIG } from "./price-list";
import {
  ALL_VIEW_ID,
  CUSTOM_VIEW_ID,
  getSelectedViewId,
  toViewParameters,
  toViewQuery,
  type SavedView,
} from "./saved-views-query";

const DEFAULT_QUERY = createDefaultQuery(PRICE_LIST_CONFIG);

const draftView: SavedView = {
  id: "view-1",
  name: "Drafts in euros",
  parameters: { search: "", filters: { status: ["draft"], currency: ["EUR"] }, sort: "name-asc" },
};

function select(query: Parameters<typeof getSelectedViewId>[0], views: SavedView[]): string {
  return getSelectedViewId(query, views, PRICE_LIST_CONFIG);
}

describe("getSelectedViewId", () => {
  it("selects All when nothing is filtered", () => {
    expect(select(DEFAULT_QUERY, [draftView])).toBe(ALL_VIEW_ID);
  });

  it("selects the saved view whose parameters match, whatever the page", () => {
    const query = { ...toViewQuery(draftView.parameters), page: 3 };

    expect(select(query, [draftView])).toBe("view-1");
  });

  it("selects Custom once a filter of a saved view changes", () => {
    const query = { ...toViewQuery(draftView.parameters), filters: { status: ["draft"], currency: ["USD"] } };

    expect(select(query, [draftView])).toBe(CUSTOM_VIEW_ID);
  });

  it("treats a different order of the same values as the same view", () => {
    const view: SavedView = { ...draftView, parameters: { ...draftView.parameters, filters: { status: ["draft", "active"] } } };
    const query = { ...toViewQuery(view.parameters), filters: { status: ["active", "draft"] } };

    expect(select(query, [view])).toBe("view-1");
  });

  it("treats a filter with no values as a filter that is not set", () => {
    expect(select({ ...DEFAULT_QUERY, filters: { status: [] } }, [draftView])).toBe(ALL_VIEW_ID);
  });
});

describe("toViewParameters", () => {
  it("drops the page", () => {
    expect(toViewParameters({ ...DEFAULT_QUERY, page: 4 })).not.toHaveProperty("page");
  });
});

describe("toViewQuery", () => {
  it("opens a saved view on the first page", () => {
    expect(toViewQuery(draftView.parameters).page).toBe(1);
  });
});
