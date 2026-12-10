import { describe, expect, it } from "vitest";

import { getEmptyStateScene } from "./empty-state-sample-data";

describe("getEmptyStateScene", () => {
  it("opens on nothing created yet", () => {
    expect(getEmptyStateScene("nothing-yet")).toMatchObject({ kind: "nothing-yet" });
  });

  it("has a feature that needs setup", () => {
    expect(getEmptyStateScene("setup-needed")).toMatchObject({ kind: "setup-needed" });
  });

  it("empties the table with filters, and with a search alone", () => {
    expect(getEmptyStateScene("no-matches")).toMatchObject({ kind: "no-matches", isSearchOnly: false });
    expect(getEmptyStateScene("search-no-matches")).toMatchObject({ kind: "no-matches", isSearchOnly: true });
  });

  it("shows the filters that are on when filters emptied the table, and the search term when only a search did", () => {
    expect(getEmptyStateScene("no-matches")).toMatchObject({ searchTerm: "", filterLabels: ["Status: scheduled", "Currency: AUD"] });
    expect(getEmptyStateScene("search-no-matches")).toMatchObject({ searchTerm: "cotton", filterLabels: [] });
  });

  it("breaks the layout on purpose in the worst case: a very long resource name and description", () => {
    const scene = getEmptyStateScene("worst-case");

    expect(scene.kind).toBe("nothing-yet");
    if (scene.kind !== "nothing-yet") return;
    expect(scene.resource.singular.length).toBeGreaterThan(50);
    expect(scene.resource.description?.length).toBeGreaterThan(120);
  });
});
