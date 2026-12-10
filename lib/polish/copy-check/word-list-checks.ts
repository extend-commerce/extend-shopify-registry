import { type BannedWord } from "../rules/banned-words";
import { type AppWordList } from "./app-word-list";
import { MASK, type ScrubbedText } from "./scrub-text";
import { findCandidateEntries, getSynonymIndex, buildSynonymPattern, type SynonymEntry, type SynonymIndex } from "./synonym-index";
import { matchCapitalisation } from "./text-parts";
import { type RuleViolation } from "./types";

export const BANNED_WORD_RULE_ID = "BANNED-WORD";
export const APP_WORD_RULE_ID = "CON-03";

const EMOJI = /\p{Extended_Pictographic}/gu;
const SYMBOLS_THAT_ARE_NOT_EMOJI = /^[©®™←-⇿]$/u;
const VAGUE_PHRASES_THAT_NEED_A_REASON = new Set(["something went wrong"]);
const ADVICE_THAT_IS_NOT_A_REASON = /^(?:please\s+)?(?:try again(?:\s+later)?|reload(?:\s+the\s+page)?|refresh(?:\s+the\s+page)?|contact\s+support)\W*$/i;

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getWordForms(term: string): string[] {
  const stem = term.endsWith("e") ? term.slice(0, -1) : term;
  return [term, `${term}s`, `${term}es`, `${term}d`, `${term}ed`, `${stem}ing`];
}

function buildBannedWordPattern(term: string): RegExp {
  const forms = getWordForms(term.trim()).map((form) => escapeForRegExp(form).replace(/\s+/g, "\\s+"));
  return new RegExp(`(?<![A-Za-z])(?:${forms.join("|")})(?![A-Za-z])`, "gi");
}

function hasReasonAfter(text: string, endIndex: number): boolean {
  const remainder = text.slice(endIndex).replace(/^[\s.,;:!\-–—]+/, "");
  return remainder.length > 0 && !ADVICE_THAT_IS_NOT_A_REASON.test(remainder);
}

function describeReplacement(replacement: string): string {
  return /[.!]$/.test(replacement) ? replacement : `Try instead: ${replacement}.`;
}

function findEmoji(text: string): string[] {
  return [...text.matchAll(EMOJI)].map((match) => match[0]).filter((symbol) => !SYMBOLS_THAT_ARE_NOT_EMOJI.test(symbol));
}

function findBannedEmoji(text: ScrubbedText, bannedWord: BannedWord): RuleViolation[] {
  return findEmoji(text.withoutQuotes).map((symbol) => ({
    message: `The emoji ${symbol} is on the banned word list.`,
    fixHint: describeReplacement(bannedWord.replacement),
  }));
}

function findBannedTerm(text: ScrubbedText, bannedWord: BannedWord): RuleViolation[] {
  const isReasonRequired = VAGUE_PHRASES_THAT_NEED_A_REASON.has(bannedWord.term.toLowerCase());
  return [...text.withoutQuotes.matchAll(buildBannedWordPattern(bannedWord.term))]
    .filter((match) => !(isReasonRequired && hasReasonAfter(text.withoutQuotes, (match.index ?? 0) + match[0].length)))
    .map((match) => ({
      message: `"${match[0]}" is on the banned word list.`,
      fixHint: describeReplacement(bannedWord.replacement),
    }));
}

export function findBannedWords(text: ScrubbedText, bannedWords: BannedWord[]): RuleViolation[] {
  return bannedWords.flatMap((bannedWord) =>
    bannedWord.kind === "emoji" ? findBannedEmoji(text, bannedWord) : findBannedTerm(text, bannedWord),
  );
}

function getPreferredPattern(index: SynonymIndex, termIndex: number, preferred: string): RegExp {
  const existing = index.preferredPatterns.get(termIndex);
  if (existing) return existing;
  const pattern = buildSynonymPattern(preferred);
  index.preferredPatterns.set(termIndex, pattern);
  return pattern;
}

function getSynonymPattern(entry: SynonymEntry): RegExp {
  entry.pattern ??= buildSynonymPattern(entry.synonym);
  return entry.pattern;
}

export function findAppWordSynonyms(text: ScrubbedText, appWordList: AppWordList | undefined): RuleViolation[] {
  if (!appWordList) return [];
  const index = getSynonymIndex(appWordList);
  const violations: RuleViolation[] = [];
  const maskedByTerm = new Map<number, string>();
  for (const entry of findCandidateEntries(index, text.withoutNames)) {
    const { preferred } = appWordList.terms[entry.termIndex];
    const withoutPreferredTerm =
      maskedByTerm.get(entry.termIndex) ??
      text.withoutNames.replace(getPreferredPattern(index, entry.termIndex, preferred), MASK);
    maskedByTerm.set(entry.termIndex, withoutPreferredTerm);
    for (const match of withoutPreferredTerm.matchAll(getSynonymPattern(entry))) {
      violations.push({
        message: `"${match[0]}" is a synonym. The app word list prefers "${preferred}".`,
        fixHint: `Write "${matchCapitalisation(match[0], preferred)}". Use one term per concept across the app.`,
      });
    }
  }
  return violations;
}
