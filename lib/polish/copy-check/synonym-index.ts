import { type AppWordList } from "./app-word-list";

export type SynonymEntry = {
  termIndex: number;
  synonymIndex: number;
  synonym: string;
  /** Compiled on first use and kept for the rest of the check_copy call. */
  pattern?: RegExp;
};

export type SynonymIndex = {
  /** Entries keyed by the first run of letters in the synonym, lowercased. */
  byFirstWord: Map<string, SynonymEntry[]>;
  /** Entries with no letters at all, which no word lookup can find. */
  withoutLetters: SynonymEntry[];
  /** One compiled pattern per term, built on first use. */
  preferredPatterns: Map<number, RegExp>;
};

const LETTER_RUN = /[A-Za-z]+/g;
const PLURAL_SUFFIXES = ["s", "es"];

const indexesByWordList = new WeakMap<AppWordList, SynonymIndex>();

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildSynonymPattern(synonym: string): RegExp {
  const words = escapeForRegExp(synonym.trim()).replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![A-Za-z])${words}(?:s|es)?(?![A-Za-z])`, "gi");
}

function getFirstWord(synonym: string): string | undefined {
  return synonym.match(LETTER_RUN)?.[0].toLowerCase();
}

function buildIndex(appWordList: AppWordList): SynonymIndex {
  const index: SynonymIndex = { byFirstWord: new Map(), withoutLetters: [], preferredPatterns: new Map() };
  appWordList.terms.forEach(({ preferred, synonyms }, termIndex) => {
    synonyms.forEach((synonym, synonymIndex) => {
      if (synonym.toLowerCase() === preferred.toLowerCase()) return;
      const entry: SynonymEntry = { termIndex, synonymIndex, synonym };
      const firstWord = getFirstWord(synonym);
      if (firstWord === undefined) {
        index.withoutLetters.push(entry);
        return;
      }
      const entries = index.byFirstWord.get(firstWord);
      if (entries) entries.push(entry);
      else index.byFirstWord.set(firstWord, [entry]);
    });
  });
  return index;
}

/** Built once per word list, so one check_copy call does the setup work once. */
export function getSynonymIndex(appWordList: AppWordList): SynonymIndex {
  const existing = indexesByWordList.get(appWordList);
  if (existing) return existing;
  const index = buildIndex(appWordList);
  indexesByWordList.set(appWordList, index);
  return index;
}

function getLookupKeys(word: string): string[] {
  return [word, ...PLURAL_SUFFIXES.filter((suffix) => word.endsWith(suffix)).map((suffix) => word.slice(0, -suffix.length))];
}

/**
 * The entries that could match the text, in word list order. A synonym can only
 * match where its first run of letters appears as a word, so most of a large word
 * list is never tried against a string.
 */
export function findCandidateEntries(index: SynonymIndex, text: string): SynonymEntry[] {
  const candidates = new Set<SynonymEntry>(index.withoutLetters);
  const seenWords = new Set<string>();
  for (const [word] of text.toLowerCase().matchAll(LETTER_RUN)) {
    if (seenWords.has(word)) continue;
    seenWords.add(word);
    for (const key of getLookupKeys(word)) {
      for (const entry of index.byFirstWord.get(key) ?? []) candidates.add(entry);
    }
  }
  return [...candidates].sort((first, second) => first.termIndex - second.termIndex || first.synonymIndex - second.synonymIndex);
}
