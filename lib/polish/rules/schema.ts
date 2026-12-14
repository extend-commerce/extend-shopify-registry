import { z } from "zod";

import { SURFACES } from "../surface";

/** Admin rule IDs look like GRM-02. POS, checkout and customer account IDs add a prefix: POS-TGT-01, EXT-TGT-01, CAC-PAG-01. */
export const RULE_ID_PATTERN = /^(?:(?:POS|EXT|CAC)-)?[A-Z]{3}-\d{2}$/;

export const RULE_TOPICS = [
  "copy",
  "design",
  "layout",
  "tables",
  "forms",
  "errors",
  "empty states",
  "onboarding",
  "pos targets",
  "pos components",
  "pos device",
  "extension targets",
  "extension components",
  "extension data",
] as const;

export type RuleTopic = (typeof RULE_TOPICS)[number];

export const CHECK_TYPES = ["lint", "review", "measure"] as const;

export type CheckType = (typeof CHECK_TYPES)[number];

export const ruleSchema = z.object({
  id: z.string().regex(RULE_ID_PATTERN),
  topic: z.enum(RULE_TOPICS),
  check: z.enum(CHECK_TYPES),
  surfaces: z.array(z.enum(SURFACES)).min(1).default(["admin"]),
  text: z.string().min(1),
  reason: z.string().min(1),
  sources: z
    .array(z.object({ label: z.string().min(1), url: z.string().url() }))
    .min(1),
});

export type Rule = z.infer<typeof ruleSchema>;

export type RulesFile = {
  intro: string;
  rules: Rule[];
};

export function getTopicTitle(topic: RuleTopic): string {
  const title = topic.startsWith("pos ") ? `POS${topic.slice(3)}` : `${topic[0].toUpperCase()}${topic.slice(1)}`;
  return `${title} rules`;
}

export function getRulesItemName(topic: RuleTopic): string {
  return `polish-rules-${topic.replace(" ", "-")}`;
}
