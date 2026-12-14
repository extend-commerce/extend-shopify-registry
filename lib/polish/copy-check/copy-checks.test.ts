import { describe, expect, it } from "vitest";

import { readBuiltRulesMarkdown } from "../built-registry";
import { POS_CHECKS } from "../check-pos/pos-checks";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { appWordListSchema } from "./app-word-list";
import { COPY_CHECKS, type CopyRuleId } from "./copy-checks";
import { RULE_EXAMPLES, type CopyExample, type RuleExamples } from "./rule-examples";
import { createScrubber } from "./scrub-text";
import { type RuleViolation } from "./types";

function runRule(ruleId: CopyRuleId, example: CopyExample): RuleViolation[] {
  const appWordList = example.appWordList === undefined ? undefined : appWordListSchema.parse(example.appWordList);
  const scrub = createScrubber(appWordList?.properNouns ?? []);
  return COPY_CHECKS[ruleId]({
    text: scrub(example.text),
    role: example.role,
    earlierStrings: example.earlierStrings ?? [],
    appWordList,
  });
}

function isCopyRuleId(ruleId: string): ruleId is CopyRuleId {
  return ruleId in COPY_CHECKS;
}

const examplesByRule = Object.entries<RuleExamples>(RULE_EXAMPLES).flatMap(([ruleId, examples]) =>
  isCopyRuleId(ruleId) ? [[ruleId, examples] as const] : [],
);

const COPY_LINT_TOPICS = ["copy", "pos components"] as const;

// A copy lint rule is checked either by a string check here or, when it reads code, by a POS design check.
function hasCheck(ruleId: string): boolean {
  return ruleId in COPY_CHECKS || POS_CHECKS.some((check) => check.ruleId === ruleId);
}

function getCopyLintRuleIds(): string[] {
  return COPY_LINT_TOPICS.flatMap((topic) =>
    parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic)
      .rules.filter((rule) => rule.check === "lint" && (rule.surfaces.includes("admin") || rule.surfaces.includes("pos")))
      .map((rule) => rule.id),
  );
}

describe("the copy lint rules", () => {
  it("each have a check, so a new lint rule cannot go unchecked", () => {
    const uncheckedRuleIds = getCopyLintRuleIds().filter((ruleId) => !hasCheck(ruleId));

    expect(uncheckedRuleIds).toEqual([]);
  });

  it("have no check left behind for a rule that is no longer a copy lint rule", () => {
    const lintRuleIds = new Set(getCopyLintRuleIds());
    const leftoverChecks = Object.keys(COPY_CHECKS).filter((ruleId) => !lintRuleIds.has(ruleId));

    expect(leftoverChecks).toEqual([]);
  });

  it("each have at least one failing and one passing example", () => {
    for (const [ruleId, examples] of examplesByRule) {
      expect(examples.fails.length, `${ruleId} failing examples`).toBeGreaterThan(0);
      expect(examples.passes.length, `${ruleId} passing examples`).toBeGreaterThan(0);
    }
    expect(Object.keys(RULE_EXAMPLES).sort()).toEqual(Object.keys(COPY_CHECKS).sort());
  });
});

describe.each(examplesByRule)("%s", (ruleId, examples) => {
  it.each(examples.fails)("flags $text", (example) => {
    const violations = runRule(ruleId, example);

    expect(violations.length).toBeGreaterThan(0);
    for (const violation of violations) {
      expect(violation.message.length).toBeGreaterThan(0);
      expect(violation.fixHint.length).toBeGreaterThan(0);
    }
  });

  it.each(examples.passes)("accepts $text", (example) => {
    expect(runRule(ruleId, example)).toEqual([]);
  });
});
