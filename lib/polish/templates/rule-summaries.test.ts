import { describe, expect, it } from "vitest";

import { readRuleSummaries } from "./rule-summaries";

describe("readRuleSummaries", () => {
  it("returns the text and check type of each rule, in the order asked", () => {
    const summaries = readRuleSummaries(["TAB-08", "ACT-01"]);

    expect(summaries.map((summary) => summary.id)).toEqual(["TAB-08", "ACT-01"]);
    expect(summaries[0].text).toContain("bulk selection");
    expect(summaries[0].check).toBe("review");
  });

  it("throws for an ID that no rule has", () => {
    expect(() => readRuleSummaries(["ZZZ-99"])).toThrow("No rule has the ID ZZZ-99");
  });
});
