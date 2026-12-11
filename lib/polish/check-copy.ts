import { readBuiltBannedWordsJson } from "./built-registry";
import { type AppWordList } from "./copy-check/app-word-list";
import { findCopyProblems } from "./copy-check/find-copy-problems";
import { renderCopyReport } from "./copy-check/render-copy-report";
import { type CopyString } from "./copy-check/types";
import { parseBannedWords } from "./rules/banned-words";
import { describeMissingForSurface, type Surface } from "./surface";

export type CheckCopyInput = { strings: CopyString[]; appWordList?: AppWordList; surface?: Surface };

export function checkCopy({ strings, appWordList, surface = "admin" }: CheckCopyInput): string {
  if (surface !== "admin") return describeMissingForSurface("copy checks", surface);
  const bannedWords = parseBannedWords(readBuiltBannedWordsJson());
  return renderCopyReport(findCopyProblems({ strings, bannedWords, appWordList }));
}
