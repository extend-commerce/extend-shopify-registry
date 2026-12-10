import { getTopicTitle, type Rule, type RuleTopic, type RulesFile } from "./schema";

function renderRule(rule: Rule): string {
  const sources = rule.sources.map((source) => `[${source.label}](${source.url})`);
  return [
    `## ${rule.id}`,
    "",
    `- Check: ${rule.check}`,
    `- Rule: ${rule.text}`,
    `- Reason: ${rule.reason}`,
    `- Source: ${sources.join(", ")}`,
    "",
  ].join("\n");
}

export function renderRulesMarkdown(topic: RuleTopic, rulesFile: RulesFile): string {
  const header = [`# ${getTopicTitle(topic)}`, "", rulesFile.intro, ""].join("\n");
  return [header, ...rulesFile.rules.map(renderRule)].join("\n");
}
