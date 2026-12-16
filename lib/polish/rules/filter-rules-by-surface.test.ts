import { describe, expect, it } from "vitest";

import { filterRulesBySurface } from "./filter-rules-by-surface";
import { type Rule } from "./schema";

function makeRule(id: string, surfaces: Rule["surfaces"]): Rule {
  return {
    id,
    topic: "copy",
    check: "lint",
    surfaces,
    text: "A rule.",
    reason: "A reason.",
    sources: [{ label: "Source", url: "https://shopify.dev" }],
  };
}

const rules = [makeRule("GRM-02", ["admin"]), makeRule("CON-01", ["admin", "pos"]), makeRule("POS-CPY-01", ["pos"])];

describe("filterRulesBySurface", () => {
  it("keeps the rules that list the surface, in order", () => {
    expect(filterRulesBySurface(rules, "pos").map((rule) => rule.id)).toEqual(["CON-01", "POS-CPY-01"]);
  });

  it("leaves a shared rule in the admin answer and drops a POS rule", () => {
    expect(filterRulesBySurface(rules, "admin").map((rule) => rule.id)).toEqual(["GRM-02", "CON-01"]);
  });
});
