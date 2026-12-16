import { describe, expect, it } from "vitest";

import { doesRuleApplyToSurface, getRuleSurfaces } from "./rule-surfaces";

describe("getRuleSurfaces", () => {
  it("reads the Surfaces line of a rule", () => {
    expect(getRuleSurfaces("GRM-02")).toEqual(["admin"]);
  });

  it("gives a rule with no Surfaces line the admin surface only", () => {
    expect(getRuleSurfaces("CON-09")).toEqual(["admin"]);
  });

  it.each(["GRM-99", "POS-ACT-01"])("throws for the rule ID %s that is in no rule file", (ruleId) => {
    expect(() => getRuleSurfaces(ruleId)).toThrow(ruleId);
  });
});

describe("doesRuleApplyToSurface", () => {
  it("is true for an admin rule on admin", () => {
    expect(doesRuleApplyToSurface("GRM-02", "admin")).toBe(true);
    expect(doesRuleApplyToSurface("CON-09", "admin")).toBe(true);
  });
});
