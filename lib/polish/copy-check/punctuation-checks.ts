import { LOADING_WORDS } from "./word-lists";
import { countWords, endsWithPeriod, getWords, splitSentences } from "./text-parts";
import { type CopyCheck, type CopyRole, type RuleViolation } from "./types";

const MAXIMUM_HEADING_WORDS = 10;
const ANY_ELLIPSIS = /\.{3,}|…/;
const LOADING_TEXT_START = new RegExp(`^\\s*(?:${LOADING_WORDS.join("|")})\\b`, "i");

export function isLoadingText(text: string): boolean {
  return LOADING_TEXT_START.test(text);
}

export const checkHeadingForm: CopyCheck = ({ text, role }) => {
  if (role !== "heading") return [];
  const violations: RuleViolation[] = [];
  const lastCharacter = /([.!?:;,])["”’)]*\s*$/.exec(text.original)?.[1];
  if (lastCharacter) {
    violations.push({
      message: `The heading ends with "${lastCharacter}".`,
      fixHint: "Headings have no ending punctuation. Remove it.",
    });
  }
  if (splitSentences(text.withoutQuotes).length > 1) {
    violations.push({
      message: "The heading is more than one sentence.",
      fixHint: "Keep a heading to one sentence. Move the rest to body text.",
    });
  }
  if (countWords(text.withoutCode) > MAXIMUM_HEADING_WORDS) {
    violations.push({
      message: `The heading is longer than ${MAXIMUM_HEADING_WORDS} words.`,
      fixHint: "Say what the page or section is for in fewer words.",
    });
  }
  return violations;
};

export const checkPeriodsInSingleSentences: CopyCheck = ({ text }) => {
  const sentences = splitSentences(text.withoutQuotes);
  if (sentences.length !== 1 || !endsWithPeriod(sentences[0])) return [];
  return [
    {
      message: "A single sentence ends with a period.",
      fixHint: "Remove the period. Use periods only when the copy has two or more sentences.",
    },
  ];
};

export const checkExclamationMarks: CopyCheck = ({ text }) => {
  if (!text.withoutCode.includes("!")) return [];
  return [
    {
      message: "The copy has an exclamation mark.",
      fixHint: "Remove it. Allow at most one per page, only for a truly exciting moment such as launching a first store.",
    },
  ];
};

export const checkQuestionMarks: CopyCheck = ({ text }) => {
  if (!text.withoutQuotes.includes("?")) return [];
  return [
    {
      message: "The copy has a question mark.",
      fixHint: "Reword it as a statement. Ask a question only when you do not know the answer, such as \"Did you forget your password?\".",
    },
  ];
};

const ROLES_WITHOUT_SENTENCE_COLONS: CopyRole[] = ["label", "placeholder", "button"];
const MINIMUM_WORDS_BEFORE_A_SENTENCE_COLON = 4;

function findColonsInsideSentences(prose: string): number[] {
  const indexes: number[] = [];
  for (const match of prose.matchAll(/:/g)) {
    const index = match.index ?? 0;
    const isTime = /\d/.test(prose[index - 1] ?? "") && /\d/.test(prose[index + 1] ?? "");
    const isLeadIn = /^\s*$/.test(prose.slice(index + 1).split("\n")[0]);
    if (isTime || isLeadIn) continue;
    const sentenceStart = Math.max(
      prose.lastIndexOf(".", index),
      prose.lastIndexOf("!", index),
      prose.lastIndexOf("?", index),
      prose.lastIndexOf("\n", index),
    );
    const wordsBefore = countWords(prose.slice(sentenceStart + 1, index));
    if (wordsBefore >= MINIMUM_WORDS_BEFORE_A_SENTENCE_COLON) indexes.push(index);
  }
  return indexes;
}

export const checkColonsAndSemicolons: CopyCheck = ({ text, role }) => {
  const violations: RuleViolation[] = [];
  if (text.withoutCode.includes(";")) {
    violations.push({
      message: "The copy has a semicolon.",
      fixHint: "Split it into two sentences, or join the ideas with \"and\".",
    });
  }
  const isRoleThatAllowsColons = role !== undefined && ROLES_WITHOUT_SENTENCE_COLONS.includes(role);
  if (!isRoleThatAllowsColons && findColonsInsideSentences(text.withoutQuotes).length > 0) {
    violations.push({
      message: "A sentence has a colon in the middle.",
      fixHint: "Remove the colon: \"Your store accepts payments with GoCoin and Shopify Payments\". Use a colon only to introduce a bulleted list.",
    });
  }
  return violations;
};

export const checkAmpersands: CopyCheck = ({ text }) => {
  if (!/(?:\s&|&\s)/.test(text.withoutCode)) return [];
  return [
    {
      message: "The copy uses an ampersand.",
      fixHint: "Write \"and\": \"Zones and rates\", not \"Zones & rates\".",
    },
  ];
};

const LIST_INTRODUCERS = new Set([
  "first", "then", "next", "now", "also", "however", "otherwise", "instead", "finally", "hi", "hello", "sorry",
  "note", "tip", "yes", "no", "please", "thanks", "ok", "okay", "if", "when", "once", "after", "before", "while",
  "because", "although", "since", "unless", "to", "for", "in", "on", "at", "here", "there", "today", "currently",
  "meanwhile", "with", "by",
]);
const MAXIMUM_WORDS_IN_LIST_ITEM_BEFORE_AND = 3;
const MAXIMUM_WORDS_IN_MIDDLE_ITEM = 4;

function findListWithoutOxfordComma(sentence: string): boolean {
  const segments = sentence.replace(/(?<=\d),(?=\d{3})/g, "").split(",").map((segment) => segment.trim());
  if (segments.length < 2) return false;
  const lastSegment = segments[segments.length - 1];
  const joined = /^(.+?)\s+(and|or)\s+(.+)$/i.exec(lastSegment);
  if (!joined) return false;
  if (countWords(joined[1]) > MAXIMUM_WORDS_IN_LIST_ITEM_BEFORE_AND) return false;
  if (countWords(joined[3]) > MAXIMUM_WORDS_IN_LIST_ITEM_BEFORE_AND) return false;
  if (segments.slice(1, -1).some((segment) => countWords(segment) > MAXIMUM_WORDS_IN_MIDDLE_ITEM)) return false;
  const firstWord = getWords(segments[0])[0]?.word.toLowerCase();
  return firstWord === undefined || !LIST_INTRODUCERS.has(firstWord);
}

export const checkOxfordComma: CopyCheck = ({ text }) =>
  splitSentences(text.withoutQuotes)
    .filter(findListWithoutOxfordComma)
    .map((sentence) => ({
      message: `"${sentence}" lists three or more items without a comma before "and" or "or".`,
      fixHint: "Add the Oxford comma: \"advertising, email marketing, and social media\".",
    }));

const MEASUREMENT_MARK = /(?<=\d)['"]/g;

export function curlyQuotes(text: string): string {
  const withApostrophes = text.replace(/(?<=[A-Za-z0-9])'(?=[A-Za-z])/g, "’");
  let isInsideDoubleQuotes = false;
  const withDoubleQuotes = withApostrophes.replace(/"/g, () => {
    isInsideDoubleQuotes = !isInsideDoubleQuotes;
    return isInsideDoubleQuotes ? "“" : "”";
  });
  return withDoubleQuotes.replace(/(^|[\s(“])'/g, "$1‘").replace(/'/g, "’");
}

export const checkCurlyQuotes: CopyCheck = ({ text }) => {
  const withoutMeasurements = text.withoutCode.replace(MEASUREMENT_MARK, "");
  if (!/['"]/.test(withoutMeasurements)) return [];
  return [
    {
      message: "The copy has straight quotes or apostrophes.",
      fixHint: `Use curly ones: ${curlyQuotes(text.original)}`,
    },
  ];
};

export const checkEllipsisCharacter: CopyCheck = ({ text, role }) => {
  const isCoveredByOtherRule = role === "placeholder" || isLoadingText(text.original);
  if (isCoveredByOtherRule || !/\.{3,}/.test(text.withoutCode)) return [];
  return [
    {
      message: "The copy uses three periods.",
      fixHint: "Use the single ellipsis character … only to show truncation. To trail off, remove it.",
    },
  ];
};

function findSpacedDashes(prose: string): RuleViolation[] {
  const violations: RuleViolation[] = [];
  if (/\s[—–]|[—–]\s/.test(prose)) {
    violations.push({
      message: "A dash has a space beside it.",
      fixHint: "Use an en dash with no spaces for a range (5–10 products). Use an em dash with no spaces only if two sentences would not be clearer.",
    });
  }
  if (/(?<=\S) - (?=\S)|\w--\w|\s--\s/.test(prose)) {
    violations.push({
      message: "A hyphen or double hyphen is used as a dash.",
      fixHint: "Split into two sentences. For a range use an en dash with no spaces (5–10).",
    });
  }
  return violations;
}

function findHyphenRanges(prose: string): RuleViolation[] {
  return [...prose.matchAll(/(?<![\w.-])(\d{1,3}-\d{1,4}|\d{4}-\d{4})(?![\w-])/g)].map((match) => ({
    message: `"${match[0]}" is a number range written with a hyphen.`,
    fixHint: `Use an en dash with no spaces: "${match[0].replace("-", "–")}".`,
  }));
}

export const checkDashes: CopyCheck = ({ text }) => [
  ...findSpacedDashes(text.withoutQuotes),
  ...findHyphenRanges(text.withoutQuotes),
];

export const checkEllipsisInPlaceholder: CopyCheck = ({ text, role }) => {
  if (role !== "placeholder" || !ANY_ELLIPSIS.test(text.original)) return [];
  return [
    {
      message: "The placeholder has an ellipsis.",
      fixHint: "Remove it: \"Search files\", not \"Start typing to search for files…\".",
    },
  ];
};

export const checkEllipsisInLoadingText: CopyCheck = ({ text, role }) => {
  if (role === "placeholder" || !isLoadingText(text.original) || !ANY_ELLIPSIS.test(text.original)) return [];
  return [
    {
      message: "The loading text has an ellipsis.",
      fixHint: "Remove it: write \"Loading orders\", not \"Loading orders...\".",
    },
  ];
};

export const checkColonAfterGroupLeadIn: CopyCheck = ({ text, role }) => {
  if (role !== "label" || !/:\s*$/.test(text.original)) return [];
  return [
    {
      message: "The lead-in text ends with a colon.",
      fixHint: "Remove the colon. Do not end the lead-in of a radio or checkbox group with one.",
    },
  ];
};
