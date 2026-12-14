import { describe, expect, it } from "vitest";

import { doesRuleApplyToSurface, getRuleSurfaces } from "./rule-surfaces";

describe("getRuleSurfaces", () => {
  it("reads the Surfaces line of a shared rule", () => {
    expect(getRuleSurfaces("GRM-02")).toEqual(["admin", "pos", "checkout", "customer-account"]);
  });

  it("gives a rule with no Surfaces line the admin surface only", () => {
    expect(getRuleSurfaces("VOI-01")).toEqual(["admin"]);
  });

  it("reads checkout and customer account on a buyer copy rule that is not for POS", () => {
    expect(getRuleSurfaces("CON-09")).toEqual(["admin", "checkout", "customer-account"]);
  });

  it("reads a POS only rule", () => {
    expect(getRuleSurfaces("POS-CPY-11")).toEqual(["pos"]);
  });

  it("reads the POS only rule that a check needs", () => {
    expect(getRuleSurfaces("POS-ACT-01")).toEqual(["pos"]);
  });

  it.each(["GRM-99", "POS-ZZZ-99"])("throws for the rule ID %s that is in no rule file", (ruleId) => {
    expect(() => getRuleSurfaces(ruleId)).toThrow(ruleId);
  });
});

describe("doesRuleApplyToSurface", () => {
  it("is true for a shared rule on both surfaces", () => {
    expect(doesRuleApplyToSurface("GRM-02", "admin")).toBe(true);
    expect(doesRuleApplyToSurface("GRM-02", "pos")).toBe(true);
  });

  it("is false for an admin only rule on POS and a POS rule on admin", () => {
    expect(doesRuleApplyToSurface("CON-09", "pos")).toBe(false);
    expect(doesRuleApplyToSurface("POS-ACT-01", "admin")).toBe(false);
  });
});
