import {
  hasBuiltChecklists,
  readBuiltBannedWordsJson,
  readBuiltChecklistsMarkdown,
  readBuiltRulesMarkdown,
} from "./built-registry";
import { parseBannedWords, renderBannedWordsMarkdown } from "./rules/banned-words";
import { parseChecklists, renderChecklistsMarkdown } from "./rules/checklists";
import { filterRulesBySurface } from "./rules/filter-rules-by-surface";
import { parseRulesMarkdown } from "./rules/parse-rules";
import { renderRulesMarkdown } from "./rules/render-rules";
import { RULE_TOPICS, type RulesFile, type RuleTopic } from "./rules/schema";
import { type Surface } from "./surface";

export const CHECKLISTS_TOPIC = "checklists";

export const GET_RULES_TOPICS = [...RULE_TOPICS, CHECKLISTS_TOPIC] as const;

export type GetRulesTopic = RuleTopic | typeof CHECKLISTS_TOPIC;

function readTopicRulesFile(topic: RuleTopic): RulesFile {
  return parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic);
}

function hasRulesForSurface(topic: GetRulesTopic, surface: Surface): boolean {
  if (topic === CHECKLISTS_TOPIC) return hasBuiltChecklists(surface);
  return filterRulesBySurface(readTopicRulesFile(topic).rules, surface).length > 0;
}

function describeNoRules(topic: GetRulesTopic, surface: Surface): string {
  const topicsWithRules = GET_RULES_TOPICS.filter((other) => hasRulesForSurface(other, surface));
  const topicList = topicsWithRules.length === 0 ? "none yet" : topicsWithRules.join(", ");
  return `There are no ${surface} rules for the topic "${topic}". Topics with ${surface} rules: ${topicList}.\n`;
}

function getTopicRules(topic: RuleTopic, surface: Surface): string {
  const rulesFile = readTopicRulesFile(topic);
  const rules = filterRulesBySurface(rulesFile.rules, surface);
  if (rules.length === 0) return describeNoRules(topic, surface);
  const rulesMarkdown = renderRulesMarkdown(topic, { ...rulesFile, rules });
  if (topic !== "copy") return rulesMarkdown;
  const bannedWords = parseBannedWords(readBuiltBannedWordsJson());
  return `${rulesMarkdown}\n${renderBannedWordsMarkdown(bannedWords)}`;
}

export function getRules(topic: GetRulesTopic, surface: Surface = "admin"): string {
  if (topic !== CHECKLISTS_TOPIC) return getTopicRules(topic, surface);
  if (!hasBuiltChecklists(surface)) return describeNoRules(topic, surface);
  return renderChecklistsMarkdown(parseChecklists(readBuiltChecklistsMarkdown(surface)));
}
