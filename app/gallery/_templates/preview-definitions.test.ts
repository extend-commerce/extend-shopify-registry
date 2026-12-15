import { describe, expect, it } from "vitest";

import { PREVIEW_DEFINITIONS, parseSelection, parseWidth, toSearchString } from "./preview-definitions";

const listPage = PREVIEW_DEFINITIONS["list-page"];

describe("parseSelection", () => {
  it("falls back to the first state and the first choice of each option", () => {
    expect(parseSelection(listPage, {})).toEqual({ state: "data", options: { views: "off" } });
  });

  it("reads a state and an option from the query", () => {
    expect(parseSelection(listPage, { state: "no-matches", views: "on" })).toEqual({
      state: "no-matches",
      options: { views: "on" },
    });
  });

  it("ignores a state that the template does not have", () => {
    expect(parseSelection(listPage, { state: "exploding" }).state).toBe("data");
  });

  it("uses the first value when a parameter is repeated", () => {
    expect(parseSelection(listPage, { state: ["loading", "empty"] }).state).toBe("loading");
  });
});

describe("parseWidth", () => {
  it("defaults to desktop", () => {
    expect(parseWidth(undefined)).toBe("desktop");
  });

  it("reads mobile, and ignores a width it does not know", () => {
    expect(parseWidth("mobile")).toBe("mobile");
    expect(parseWidth("tablet")).toBe("desktop");
  });
});

describe("toSearchString", () => {
  it("writes the state and each option", () => {
    expect(toSearchString({ state: "empty", options: { views: "on" } })).toBe("state=empty&views=on");
  });

  it("adds extra parameters after the selection", () => {
    expect(toSearchString({ state: "data", options: {} }, { width: "mobile" })).toBe("state=data&width=mobile");
  });
});

describe("the list page preview", () => {
  it("offers the five states the ticket names", () => {
    expect(listPage.states.map((state) => state.label)).toEqual([
      "Data",
      "Loading",
      "Empty",
      "No matches",
      "Worst case",
    ]);
  });
});

describe("the detail page preview", () => {
  const detailPage = PREVIEW_DEFINITIONS["detail-page"];

  it("offers the loading, error, empty and worst case states, and keeps the list page's nav item", () => {
    expect(detailPage.states.map((state) => state.key)).toEqual([
      "data",
      "loading",
      "load-error",
      "no-customers",
      "save-error",
      "worst-case",
    ]);
    expect(detailPage.currentNavItem).toBeUndefined();
  });

  it("explains the two states that need the merchant to act", () => {
    expect(detailPage.stateHints?.["load-error"]).toContain("Retry");
    expect(detailPage.stateHints?.["save-error"]).toContain("Save");
  });
});

describe("the settings page preview", () => {
  const settingsPage = PREVIEW_DEFINITIONS["settings-page"];

  it("offers the states that apply to a form with no rows, and highlights Settings in the frame", () => {
    expect(settingsPage.states.map((state) => state.key)).toEqual([
      "data",
      "loading",
      "load-error",
      "save-error",
      "worst-case",
    ]);
    expect(settingsPage.currentNavItem).toBe("Settings");
  });
});

describe("the empty state preview", () => {
  const emptyState = PREVIEW_DEFINITIONS["empty-state"];

  it("offers the three cases, a search that matched nothing, and the worst case", () => {
    expect(emptyState.states.map((state) => state.key)).toEqual([
      "nothing-yet",
      "setup-needed",
      "no-matches",
      "search-no-matches",
      "worst-case",
    ]);
  });

  it("opens on nothing yet", () => {
    expect(parseSelection(emptyState, {}).state).toBe("nothing-yet");
  });
});

describe("the onboarding preview", () => {
  const onboarding = PREVIEW_DEFINITIONS.onboarding;

  it("offers fresh, in progress, all done, dismissed and loading, plus the worst case, and highlights Home", () => {
    expect(onboarding.states.map((state) => state.key)).toEqual([
      "fresh",
      "in-progress",
      "all-done",
      "dismissed",
      "loading",
      "worst-case",
    ]);
    expect(onboarding.currentNavItem).toBe("Home");
  });

  it("tells the engineer what to press to see the states that need a click", () => {
    expect(onboarding.stateHints?.["all-done"]).toContain("Remove guide");
    expect(onboarding.stateHints?.dismissed).toContain("Show setup guide");
  });
});

describe("the home page preview", () => {
  const homePage = PREVIEW_DEFINITIONS["home-page"];

  it("offers the loading, fresh, working, dismissed, failed and worst case states, and highlights Home", () => {
    expect(homePage.states.map((state) => state.key)).toEqual([
      "working",
      "loading",
      "fresh",
      "dismissed",
      "metrics-failed",
      "partial",
      "worst-case",
    ]);
    expect(homePage.currentNavItem).toBe("Home");
  });

  it("explains the failed metrics, and starts with theme extensions off", () => {
    expect(homePage.stateHints?.["metrics-failed"]).toContain("Retry");
    expect(parseSelection(homePage, {}).options.extensions).toBe("off");
  });
});

describe("the create page preview", () => {
  const createPage = PREVIEW_DEFINITIONS["create-page"];

  it("offers the create states, including an unfinished save and many products", () => {
    expect(createPage.states.map((state) => state.key)).toEqual([
      "untouched",
      "dirty",
      "invalid",
      "saving",
      "save-failed",
      "unfinished",
      "created",
      "nothing-picked",
      "many-products",
      "worst-case",
    ]);
  });

  it("explains the states that need the merchant to act", () => {
    expect(createPage.stateHints?.invalid).toContain("focus moves to the name");
    expect(createPage.stateHints?.unfinished).toContain("didn’t finish");
    expect(createPage.stateHints?.created).toContain("toast");
  });
});

describe("the import page preview", () => {
  const importPage = PREVIEW_DEFINITIONS["import-page"];

  it("offers every job state, including a lost connection that is not a failure, and the worst case", () => {
    expect(importPage.states.map((state) => state.key)).toEqual([
      "no-file",
      "wrong-type",
      "too-large",
      "ready",
      "uploading",
      "running-unknown",
      "running",
      "canceling",
      "canceled",
      "all-imported",
      "some-failed",
      "all-failed",
      "job-failed",
      "job-failed-nothing",
      "job-failed-unknown",
      "progress-unavailable",
      "worst-case",
    ]);
  });

  it("tells the engineer that a lost connection is not a failed import", () => {
    expect(importPage.stateHints?.["progress-unavailable"]).toContain("did not fail");
  });

  it("explains how to reach the cancel result and how a failed job retries", () => {
    expect(importPage.stateHints?.running).toContain("Cancel import");
    expect(importPage.stateHints?.["job-failed"]).toContain("same file");
  });
});

describe("the report page preview", () => {
  const reportPage = PREVIEW_DEFINITIONS["report-page"];

  it("offers loading, updating, an empty range, both failures and the worst case", () => {
    expect(reportPage.states.map((state) => state.key)).toEqual([
      "data",
      "loading",
      "updating",
      "empty",
      "failed",
      "breakdown-failed",
      "worst-case",
    ]);
  });

  it("explains the states that need a word", () => {
    expect(reportPage.stateHints?.updating).toContain("previous numbers");
    expect(reportPage.stateHints?.failed).toContain("Retry");
    expect(reportPage.stateHints?.["breakdown-failed"]).toContain("totals");
  });
});
