import { z } from "zod";

import bannedWordsItem from "@/public/r/polish-banned-words.json";
import checklistsItem from "@/public/r/polish-checklists.json";
import copyRulesItem from "@/public/r/polish-rules-copy.json";
import designRulesItem from "@/public/r/polish-rules-design.json";
import emptyStatesRulesItem from "@/public/r/polish-rules-empty-states.json";
import errorsRulesItem from "@/public/r/polish-rules-errors.json";
import formsRulesItem from "@/public/r/polish-rules-forms.json";
import layoutRulesItem from "@/public/r/polish-rules-layout.json";
import onboardingRulesItem from "@/public/r/polish-rules-onboarding.json";
import tablesRulesItem from "@/public/r/polish-rules-tables.json";

import { type RuleTopic } from "./rules/schema";

const builtItemSchema = z.object({
  name: z.string(),
  files: z.array(z.object({ path: z.string(), content: z.string() })).length(1),
});

// These are the files `shadcn build` writes to public/r, so the MCP serves exactly
// what `npx shadcn add` installs. Importing them also bundles them into the route.
const RULES_ITEMS: Record<RuleTopic, unknown> = {
  copy: copyRulesItem,
  design: designRulesItem,
  layout: layoutRulesItem,
  tables: tablesRulesItem,
  forms: formsRulesItem,
  errors: errorsRulesItem,
  "empty states": emptyStatesRulesItem,
  onboarding: onboardingRulesItem,
};

function readContent(item: unknown): string {
  return builtItemSchema.parse(item).files[0].content;
}

export function readBuiltRulesMarkdown(topic: RuleTopic): string {
  return readContent(RULES_ITEMS[topic]);
}

export function readBuiltChecklistsMarkdown(): string {
  return readContent(checklistsItem);
}

export function readBuiltBannedWordsJson(): string {
  return readContent(bannedWordsItem);
}
