import { describe, expect, it } from "vitest";

import { readBuiltRulesMarkdown } from "../built-registry";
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

// POS-CPY-05 reads code, not strings, so its check is a check_design one.
const COPY_LINT_RULES_CHECKED_IN_CODE = ["POS-CPY-05"];

// POS-ACT-01 is a button string check. Its rule file, `pos components`, is not built yet.
const CHECKED_RULES_WITHOUT_A_FILE_YET = ["POS-ACT-01"];

function getCopyLintRuleIds(): string[] {
  return parseRulesMarkdown(readBuiltRulesMarkdown("copy"), "copy")
    .rules.filter((rule) => rule.check === "lint" && !COPY_LINT_RULES_CHECKED_IN_CODE.includes(rule.id))
    .map((rule) => rule.id);
}

describe("the copy lint rules", () => {
  it("each have a check, so a new lint rule cannot go unchecked", () => {
    const uncheckedRuleIds = getCopyLintRuleIds().filter((ruleId) => !(ruleId in COPY_CHECKS));

    expect(uncheckedRuleIds).toEqual([]);
  });

  it("have no check left behind for a rule that is no longer a copy lint rule", () => {
    const lintRuleIds = new Set([...getCopyLintRuleIds(), ...CHECKED_RULES_WITHOUT_A_FILE_YET]);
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
