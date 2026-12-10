import { describe, expect, it } from "vitest";

import { renderCopyReport } from "./render-copy-report";

describe("renderCopyReport", () => {
  it("lists each flagged string with its rule IDs, messages and fix hints", () => {
    const markdown = renderCopyReport([
      { text: "Save Product", role: "button", problems: [{ ruleId: "GRM-02", message: "Looks like title case.", fixHint: "Use sentence case." }] },
      { text: "Save", role: "button", problems: [] },
    ]);

    expect(markdown).toContain("1 of 2 strings have problems (1 problem in all).");
    expect(markdown).toContain('## 1. button "Save Product"');
    expect(markdown).toContain("- GRM-02: Looks like title case.\n  Fix: Use sentence case.");
    expect(markdown).toContain("No problems in string 2.");
  });

  it("says that every flag must be fixed or justified", () => {
    const markdown = renderCopyReport([{ text: "Hi!", role: undefined, problems: [{ ruleId: "GRM-08", message: "m", fixHint: "f" }] }]);

    expect(markdown).toContain("Fix every problem, or write the reason in the pull request.");
  });

  it("points to the copy checklist when nothing is flagged", () => {
    const markdown = renderCopyReport([{ text: "Save", role: "button", problems: [] }]);

    expect(markdown).toContain("No problems found in 1 string.");
    expect(markdown).toContain('get_rules with topic "checklists"');
  });

  it("shows a string with no role without a role label", () => {
    const markdown = renderCopyReport([{ text: "Hi!", role: undefined, problems: [{ ruleId: "GRM-08", message: "m", fixHint: "f" }] }]);

    expect(markdown).toContain('## 1. "Hi!"');
  });
});
