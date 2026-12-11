import { readBuiltRulesMarkdown } from "../built-registry";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { RULE_TOPICS, type Rule } from "../rules/schema";

export type RuleSummary = Pick<Rule, "id" | "text" | "check">;

function readAllRules(): Rule[] {
  return RULE_TOPICS.flatMap((topic) => parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules);
}

/** Looks each ID up in the built rules, in the order given. Throws on an ID no rule has. */
export function readRuleSummaries(ruleIds: readonly string[]): RuleSummary[] {
  const rulesById = new Map(readAllRules().map((rule) => [rule.id, rule]));
  return ruleIds.map((ruleId) => {
    const rule = rulesById.get(ruleId);
    if (!rule) throw new Error(`No rule has the ID ${ruleId}`);
    return { id: rule.id, text: rule.text, check: rule.check };
  });
}
