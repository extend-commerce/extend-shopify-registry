import { type BannedWord } from "../rules/banned-words";
import { doesRuleApplyToSurface } from "../rules/rule-surfaces";
import { type Surface } from "../surface";
import { type AppWordList } from "./app-word-list";
import { COPY_CHECKS } from "./copy-checks";
import { createScrubber } from "./scrub-text";
import { type CopyCheck, type CopyProblem, type CopyRole, type CopyString } from "./types";
import { BANNED_WORD_RULE_ID, findBannedWords } from "./word-list-checks";

export type CopyStringReport = { text: string; role: CopyRole | undefined; problems: CopyProblem[] };

export type FindCopyProblemsInput = {
  strings: CopyString[];
  bannedWords: BannedWord[];
  appWordList?: AppWordList;
  surface?: Surface;
};

const RULE_CHECKS: [string, CopyCheck][] = Object.entries<CopyCheck>(COPY_CHECKS);

function removeDuplicates(problems: CopyProblem[]): CopyProblem[] {
  const seen = new Set<string>();
  return problems.filter((problem) => {
    const key = `${problem.ruleId}|${problem.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function findCopyProblems({
  strings,
  bannedWords,
  appWordList,
  surface = "admin",
}: FindCopyProblemsInput): CopyStringReport[] {
  const surfaceChecks = RULE_CHECKS.filter(([ruleId]) => doesRuleApplyToSurface(ruleId, surface));
  const scrub = createScrubber(appWordList?.properNouns ?? []);
  return strings.map((string, index) => {
    const text = scrub(string.text);
    const context = { text, role: string.role, earlierStrings: strings.slice(0, index), appWordList };
    const bannedWordProblems = findBannedWords(text, bannedWords).map((violation) => ({
      ruleId: BANNED_WORD_RULE_ID,
      ...violation,
    }));
    const ruleProblems = surfaceChecks.flatMap(([ruleId, check]) =>
      check(context).map((violation) => ({ ruleId, ...violation })),
    );
    return { text: string.text, role: string.role, problems: removeDuplicates([...bannedWordProblems, ...ruleProblems]) };
  });
}
