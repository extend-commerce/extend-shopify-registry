import { describe, expect, it } from "vitest";

import { doesRuleApplyToSurface, getRuleSurfaces } from "./rule-surfaces";

describe("getRuleSurfaces", () => {
  it("reads the Surfaces line of a shared rule", () => {
    expect(getRuleSurfaces("GRM-02")).toEqual(["admin", "pos"]);
  });

  it("gives a rule with no Surfaces line the admin surface only", () => {
    expect(getRuleSurfaces("CON-09")).toEqual(["admin"]);
  });

  it("reads a POS only rule", () => {
    expect(getRuleSurfaces("POS-CPY-11")).toEqual(["pos"]);
  });

  it("counts a POS rule that has no built rule file yet as POS only", () => {
    expect(getRuleSurfaces("POS-ACT-01")).toEqual(["pos"]);
  });

  it("throws for an admin rule ID that does not exist", () => {
    expect(() => getRuleSurfaces("GRM-99")).toThrow("GRM-99");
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
