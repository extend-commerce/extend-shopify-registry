import {
  readBuiltBannedWordsJson,
  readBuiltChecklistsMarkdown,
  readBuiltRulesMarkdown,
} from "./built-registry";
import { parseBannedWords, renderBannedWordsMarkdown } from "./rules/banned-words";
import { parseChecklists, renderChecklistsMarkdown } from "./rules/checklists";
import { parseRulesMarkdown } from "./rules/parse-rules";
import { renderRulesMarkdown } from "./rules/render-rules";
import { RULE_TOPICS, type RuleTopic } from "./rules/schema";

export const CHECKLISTS_TOPIC = "checklists";

export const GET_RULES_TOPICS = [...RULE_TOPICS, CHECKLISTS_TOPIC] as const;

export type GetRulesTopic = RuleTopic | typeof CHECKLISTS_TOPIC;

function getTopicRules(topic: RuleTopic): string {
  const rulesFile = parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic);
  const rulesMarkdown = renderRulesMarkdown(topic, rulesFile);
  if (topic !== "copy") return rulesMarkdown;
  const bannedWords = parseBannedWords(readBuiltBannedWordsJson());
  return `${rulesMarkdown}\n${renderBannedWordsMarkdown(bannedWords)}`;
}

export function getRules(topic: GetRulesTopic): string {
  if (topic === CHECKLISTS_TOPIC) {
    return renderChecklistsMarkdown(parseChecklists(readBuiltChecklistsMarkdown()));
  }
  return getTopicRules(topic);
}
