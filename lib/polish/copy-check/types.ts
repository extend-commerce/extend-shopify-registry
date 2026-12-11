import { type AppWordList } from "./app-word-list";
import { type ScrubbedText } from "./scrub-text";

export const COPY_ROLES = [
  "heading",
  "button",
  "body",
  "error",
  "placeholder",
  "toast",
  "label",
  "empty state",
] as const;

export type CopyRole = (typeof COPY_ROLES)[number];

export type CopyString = { text: string; role?: CopyRole };

export type CopyProblem = { ruleId: string; message: string; fixHint: string };

export type RuleViolation = { message: string; fixHint: string };

export type CopyCheckContext = {
  text: ScrubbedText;
  role: CopyRole | undefined;
  earlierStrings: CopyString[];
  appWordList: AppWordList | undefined;
};

export type CopyCheck = (context: CopyCheckContext) => RuleViolation[];
