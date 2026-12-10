import { describe, expect, it } from "vitest";

import { DEFAULT_QUERY } from "./price-list-query";
import {
  ALL_VIEW_ID,
  CUSTOM_VIEW_ID,
  getSelectedViewId,
  toViewParameters,
  toViewQuery,
  type SavedView,
} from "./saved-views-query";

const draftView: SavedView = {
  id: "view-1",
  name: "Drafts in euros",
  parameters: { search: "", statuses: ["draft"], currencies: ["EUR"], sort: "name-asc" },
};

describe("getSelectedViewId", () => {
  it("selects All price lists when nothing is filtered", () => {
    expect(getSelectedViewId(DEFAULT_QUERY, [draftView])).toBe(ALL_VIEW_ID);
  });

  it("selects the saved view whose parameters match, whatever the page", () => {
    const query = { ...toViewQuery(draftView.parameters), page: 3 };

    expect(getSelectedViewId(query, [draftView])).toBe("view-1");
  });

  it("selects Custom once a filter of a saved view changes", () => {
    const query = { ...toViewQuery(draftView.parameters), currencies: ["USD"] };

    expect(getSelectedViewId(query, [draftView])).toBe(CUSTOM_VIEW_ID);
  });

  it("treats a different order of the same statuses as the same view", () => {
    const view: SavedView = { ...draftView, parameters: { ...draftView.parameters, statuses: ["draft", "active"] } };
    const query = { ...toViewQuery(view.parameters), statuses: ["active" as const, "draft" as const] };

    expect(getSelectedViewId(query, [view])).toBe("view-1");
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
