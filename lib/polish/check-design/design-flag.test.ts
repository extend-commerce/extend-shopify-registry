import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { parseRulesMarkdown } from "../rules/parse-rules";
import { DESIGN_CHECKS } from "./design-flag";

const DESIGN_RULES_PATH = fileURLToPath(
  new URL("../../../registry/extend-shopify/polish/rules/design.md", import.meta.url),
);

describe("the design checks", () => {
  it("point at design rules that exist and are marked lint", () => {
    const { rules } = parseRulesMarkdown(readFileSync(DESIGN_RULES_PATH, "utf8"), "design");

    for (const check of Object.values(DESIGN_CHECKS)) {
      const rule = rules.find((candidate) => candidate.id === check.ruleId);
      expect(rule, check.ruleId).toBeDefined();
      expect(rule?.check, check.ruleId).toBe("lint");
    }
  });
});
