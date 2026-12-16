import { describe, expect, it } from "vitest";

import { filterRulesBySurface } from "./filter-rules-by-surface";
import { type Rule } from "./schema";

function makeRule(id: string): Rule {
  return {
    id,
    topic: "copy",
    check: "lint",
    surfaces: ["admin"],
    text: "A rule.",
    reason: "A reason.",
    sources: [{ label: "Source", url: "https://shopify.dev" }],
  };
}

describe("filterRulesBySurface", () => {
  it("keeps the rules that list the surface, in order", () => {
    const rules = [makeRule("GRM-02"), makeRule("CON-01")];

    expect(filterRulesBySurface(rules, "admin").map((rule) => rule.id)).toEqual(["GRM-02", "CON-01"]);
  });
});
