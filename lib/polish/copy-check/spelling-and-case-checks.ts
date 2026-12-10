import {
  buildBritishToAmericanSpellings,
  CANONICAL_SHOPIFY_NAMES,
  CAPITALISED_MONTHS_AND_DAYS,
  COMMON_ADMIN_WORDS,
  COMPOUND_MODIFIER_PHRASES,
  SMALL_WORDS,
  UNITS_OF_TIME_FOR_MODIFIERS,
  WORDS_THAT_END_A_MODIFIER,
} from "./word-lists";
import { MASK } from "./scrub-text";
import { matchCapitalisation, getWords } from "./text-parts";
import { type CopyCheck, type RuleViolation } from "./types";

const AMERICAN_SPELLINGS = buildBritishToAmericanSpellings();

export const checkAmericanSpelling: CopyCheck = ({ text }) => {
  const violations: RuleViolation[] = [];
  for (const { word } of getWords(text.withoutNames)) {
    const american = AMERICAN_SPELLINGS.get(word.toLowerCase());
    if (!american) continue;
    violations.push({
      message: `"${word}" is British spelling.`,
      fixHint: `Write "${matchCapitalisation(word, american)}". Shopify uses American English.`,
    });
  }
  return violations;
};

const SENTENCE_CASE_ROLES = new Set(["heading", "button"]);

function isTitleCaseWord(word: string): boolean {
  return /^[A-Z][a-z]/.test(word.replace(/['’]/g, ""));
}

export const checkSentenceCase: CopyCheck = ({ text, role }) => {
  if (!role || !SENTENCE_CASE_ROLES.has(role)) return [];
  const titleCaseWords = getWords(text.withoutNames)
    .filter(({ word, isSentenceStart }) => !isSentenceStart && isTitleCaseWord(word))
    .map(({ word }) => word)
    .filter((word) => !CAPITALISED_MONTHS_AND_DAYS.has(word.toLowerCase()))
    .filter((word) => SMALL_WORDS.has(word.toLowerCase()) || COMMON_ADMIN_WORDS.has(word.toLowerCase()));
  if (titleCaseWords.length === 0) return [];
  const quotedWords = titleCaseWords.map((word) => `"${word}"`).join(", ");
  return [
    {
      message: `"${text.original}" looks like title case: ${quotedWords} should not be capitalised.`,
      fixHint: "Capitalise only the first word and proper names. Write \"Create purchase order\", not \"Create Purchase Order\".",
    },
  ];
};

const CANONICAL_NAME_BY_LOWERCASE = new Map<string, string>(
  CANONICAL_SHOPIFY_NAMES.map((name) => [name.toLowerCase(), name]),
);

const CANONICAL_NAME_PATTERN = new RegExp(
  `(?<![A-Za-z])(?:${[...CANONICAL_SHOPIFY_NAMES]
    .sort((first, second) => second.length - first.length)
    .map((name) => name.replace(/ /g, "\\s+"))
    .join("|")})(?![A-Za-z])`,
  "gi",
);

const ORDINARY_FEATURE_WORDS = new Set(["admin", "navigation", "blog", "blogs", "page", "pages"]);

function isAllCapitals(text: string): boolean {
  return !/[a-z]/.test(text);
}

function findMiscasedShopifyNames(original: string): RuleViolation[] {
  const violations: RuleViolation[] = [];
  for (const match of original.matchAll(CANONICAL_NAME_PATTERN)) {
    const canonical = CANONICAL_NAME_BY_LOWERCASE.get(match[0].toLowerCase().replace(/\s+/g, " "));
    if (!canonical || match[0] === canonical) continue;
    violations.push({
      message: `"${match[0]}" is a Shopify product name written with the wrong capitals.`,
      fixHint: `Write "${canonical}".`,
    });
  }
  return violations;
}

function findCapitalisedFeatureWords(prose: string, role: string | undefined): RuleViolation[] {
  if (role === "heading" || role === "button") return [];
  const words = getWords(prose);
  return words
    .filter(({ word, isSentenceStart }) => !isSentenceStart && ORDINARY_FEATURE_WORDS.has(word.toLowerCase()))
    .filter(({ word }) => isTitleCaseWord(word))
    .filter(({ index }) => !new RegExp(`${MASK}\\s+$`).test(prose.slice(0, index)))
    .map(({ word }) => ({
      message: `"${word}" is an ordinary feature word, so it stays lowercase in a sentence.`,
      fixHint: `Write "${word.toLowerCase()}". Only Shopify-unique product names and proper nouns take capitals.`,
    }));
}

function findCapitalAfterSlash(text: string): RuleViolation[] {
  return [...text.matchAll(/(?<=[A-Za-z])\/[A-Z][a-z]+/g)].map((match) => ({
    message: `"${match[0].slice(1)}" starts with a capital after a slash.`,
    fixHint: `Lowercase the first letter after a slash: "ZIP/postal code", not "ZIP/Postal code".`,
  }));
}

export const checkProperNames: CopyCheck = ({ text, role }) => {
  if (isAllCapitals(text.original)) return [];
  return [
    ...findMiscasedShopifyNames(text.withoutQuotes),
    ...findCapitalisedFeatureWords(text.withoutNames, role),
    ...findCapitalAfterSlash(text.withoutQuotes),
  ];
};

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan not\b|\bcannot\b/gi, "can’t"],
  [/\bdo not\b/gi, "don’t"],
  [/\bdoes not\b/gi, "doesn’t"],
  [/\bdid not\b/gi, "didn’t"],
  [/\bis not\b/gi, "isn’t"],
  [/\bare not\b/gi, "aren’t"],
  [/\bwas not\b/gi, "wasn’t"],
  [/\bwere not\b/gi, "weren’t"],
  [/\bhave not\b/gi, "haven’t"],
  [/\bhas not\b/gi, "hasn’t"],
  [/\bhad not\b/gi, "hadn’t"],
  [/\bwill not\b/gi, "won’t"],
  [/\bwould not\b/gi, "wouldn’t"],
  [/\bshould not\b/gi, "shouldn’t"],
  [/\bcould not\b/gi, "couldn’t"],
  [/\bit is\b(?!\s*(?:[.,;:!?]|$))/gi, "it’s"],
  [/\bthat is\b(?!\s*(?:[.,;:!?]|$))/gi, "that’s"],
  [/\bthere is\b(?!\s*(?:[.,;:!?]|$))/gi, "there’s"],
  [/\byou are\b(?!\s*(?:[.,;:!?]|$))/gi, "you’re"],
  [/\bwe are\b(?!\s*(?:[.,;:!?]|$))/gi, "we’re"],
  [/\bthey are\b(?!\s*(?:[.,;:!?]|$))/gi, "they’re"],
  [/\byou will\b(?!\s*(?:[.,;:!?]|$))/gi, "you’ll"],
  [/\bI am\b/g, "I’m"],
  [/\blet us\b/gi, "let’s"],
];

export const checkContractions: CopyCheck = ({ text }) => {
  const matches = CONTRACTIONS.flatMap(([pattern, contraction]) =>
    [...text.withoutNames.matchAll(pattern)].map((match) => ({
      text: match[0],
      start: match.index ?? 0,
      contraction,
    })),
  ).sort((first, second) => first.start - second.start);
  let lastEnd = -1;
  const separateMatches = matches.filter((match) => {
    if (match.start < lastEnd) return false;
    lastEnd = match.start + match.text.length;
    return true;
  });
  return separateMatches.map((match) => ({
    message: `"${match.text}" can be a contraction.`,
    fixHint: `Write "${matchCapitalisation(match.text, match.contraction)}". Shopify copy uses contractions.`,
  }));
};

const NOT_A_NOUN_FOLLOWER_FOR_NUMBERS = new Set([
  ...WORDS_THAT_END_A_MODIFIER,
  "ago", "old", "left", "later", "before", "after", "remaining", "total", "max", "min",
]);

function findUnhyphenatedModifierPhrases(prose: string): RuleViolation[] {
  const violations: RuleViolation[] = [];
  for (const phrase of COMPOUND_MODIFIER_PHRASES) {
    const pattern = new RegExp(`\\b${phrase.replace(/ /g, "\\s+")}\\s+([A-Za-z]+)`, "gi");
    for (const match of prose.matchAll(pattern)) {
      if (WORDS_THAT_END_A_MODIFIER.has(match[1].toLowerCase())) continue;
      const hyphenated = phrase.replace(/ /g, "-");
      violations.push({
        message: `"${match[0]}" has a compound modifier without hyphens.`,
        fixHint: `Hyphenate a compound modifier before a noun: "${hyphenated} ${match[1]}".`,
      });
    }
  }
  return violations;
}

function findUnhyphenatedNumberModifiers(prose: string): RuleViolation[] {
  const pattern = new RegExp(`\\b(\\d+)\\s+(${UNITS_OF_TIME_FOR_MODIFIERS.join("|")})\\s+([A-Za-z]+)`, "gi");
  return [...prose.matchAll(pattern)]
    .filter((match) => match[1] !== "1" && !NOT_A_NOUN_FOLLOWER_FOR_NUMBERS.has(match[3].toLowerCase()))
    .map((match) => ({
      message: `"${match[0]}" has a compound modifier without hyphens.`,
      fixHint: `Write "${match[1]}-${match[2]} ${match[3]}".`,
    }));
}

function findUnhyphenatedBasedModifiers(prose: string): RuleViolation[] {
  const pattern = /\b([A-Za-z]+)\s+based\s+(?!on\b|in\b|at\b|upon\b|out\b|and\b|or\b|[a-z]+ly\b)([A-Za-z]+)/gi;
  const aboveTheNoun = new Set(["is", "are", "was", "were", "be", "been", "not", "and", "or", "only", "mostly", "partly", "solely"]);
  return [...prose.matchAll(pattern)]
    .filter((match) => !aboveTheNoun.has(match[1].toLowerCase()))
    .map((match) => ({
      message: `"${match[0]}" has a compound modifier without a hyphen.`,
      fixHint: `Write "${match[1]}-based ${match[2]}".`,
    }));
}

function findHyphenatedEmailAndEcommerce(prose: string): RuleViolation[] {
  return [...prose.matchAll(/\be-(mail|commerce)\b/gi)].map((match) => ({
    message: `"${match[0]}" is hyphenated.`,
    fixHint: `Write "${match[0].replace("-", "").toLowerCase()}". Shopify never hyphenates "ecommerce" or "email".`,
  }));
}

export const checkHyphens: CopyCheck = ({ text }) => [
  ...findHyphenatedEmailAndEcommerce(text.withoutNames),
  ...findUnhyphenatedModifierPhrases(text.withoutNames),
  ...findUnhyphenatedNumberModifiers(text.withoutNames),
  ...findUnhyphenatedBasedModifiers(text.withoutNames),
];

const COUNTRY_ABBREVIATION = /\b(?:US|U\.S\.A?\.?|USA|UK|U\.K\.)(?![A-Za-z])/g;
const FOLLOWERS_THAT_MEAN_A_NOUN_USE = new Set([
  "and", "or", "to", "in", "on", "for", "from", "with", "only", "is", "are", "was", "were", "will", "at", "as",
  "than", "but", "if", "when", "by", "of", "can", "may", "must",
]);

function nextWordAfter(prose: string, index: number): string | undefined {
  return /^[\s]*([A-Za-z]+)/.exec(prose.slice(index))?.[1]?.toLowerCase();
}

function isCountryUsedAsNoun(prose: string, endIndex: number): boolean {
  if (/^\s*(?:$|[.,;:!?)])/.test(prose.slice(endIndex))) return true;
  const followingWord = nextWordAfter(prose, endIndex);
  return followingWord !== undefined && FOLLOWERS_THAT_MEAN_A_NOUN_USE.has(followingWord);
}

export const checkCountryNames: CopyCheck = ({ text }) => {
  if (isAllCapitals(text.original)) return [];
  const prose = text.withoutNames;
  return [...prose.matchAll(COUNTRY_ABBREVIATION)]
    .filter((match) => /^USA|\./.test(match[0]) || isCountryUsedAsNoun(prose, (match.index ?? 0) + match[0].length))
    .map((match) => ({
      message: `"${match[0]}" is used as a noun.`,
      fixHint: "Spell out a country name used as a noun: \"the United States\", \"the United Kingdom\". Use \"US\" or \"UK\" only as an adjective, as in \"US currency\".",
    }));
};
