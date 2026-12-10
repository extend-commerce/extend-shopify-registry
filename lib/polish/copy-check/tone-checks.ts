import {
  ERROR_IDIOMS,
  ERROR_SCARY_TERMS,
  GENERALISING_WORDS,
  SUCCESS_CLAIM_WORDS,
} from "./word-lists";
import { findPlaceholderNames } from "./scrub-text";
import { countWords, splitSentences } from "./text-parts";
import { type CopyCheck, type CopyRole, type RuleViolation } from "./types";

const ROLES_THAT_MAKE_SUCCESS_CLAIMS: (CopyRole | undefined)[] = [undefined, "heading", "body", "empty state"];
const ROLES_THAT_CARRY_ERRORS: (CopyRole | undefined)[] = ["error", "toast"];

function buildWordPattern(words: readonly string[]): RegExp {
  return new RegExp(`\\b(?:${words.map((word) => word.replace(/ /g, "\\s+")).join("|")})\\b`, "gi");
}

const GENERALISING_PATTERN = buildWordPattern(GENERALISING_WORDS);
const SUCCESS_CLAIM_PATTERN = buildWordPattern(SUCCESS_CLAIM_WORDS);

export const checkGeneralisedSuccess: CopyCheck = ({ text, role }) => {
  if (!ROLES_THAT_MAKE_SUCCESS_CLAIMS.includes(role)) return [];
  return splitSentences(text.withoutQuotes)
    .filter((sentence) => sentence.match(SUCCESS_CLAIM_PATTERN) !== null)
    .flatMap((sentence) => [...sentence.matchAll(GENERALISING_PATTERN)])
    .map((match) => ({
      message: `"${match[0]}" generalises success.`,
      fixHint: "Avoid \"every\", \"all\" and \"most\" about success. Say what the merchant can do, and be specific.",
    }));
};

const ROLES_WITH_RUNNING_TEXT: (CopyRole | undefined)[] = ["body", "error", "toast", "empty state"];
const MERCHANT_INPUT_NAME = /(?:query|search|term|keyword|input|title|tag|handle|file|filename|productname|collectionname|viewname)$/i;
const MINIMUM_WORDS_AROUND_A_PLACEHOLDER = 2;

function isInsideQuotationMarks(original: string, index: number, length: number): boolean {
  const before = original[index - 1] ?? "";
  const after = original[index + length] ?? "";
  return /["“]/.test(before) && /["”]/.test(after);
}

export const checkMerchantInputQuotes: CopyCheck = ({ text, role }) => {
  if (!ROLES_WITH_RUNNING_TEXT.includes(role)) return [];
  if (countWords(text.withoutCode) < MINIMUM_WORDS_AROUND_A_PLACEHOLDER) return [];
  const violations: RuleViolation[] = [];
  for (const match of text.original.matchAll(/\{\{[^}]*\}\}|\$\{[^}]*\}|\{[^{}\n]*\}/g)) {
    const placeholderName = findPlaceholderNames(match[0])[0] ?? "";
    const lastPart = placeholderName.split(".").pop() ?? "";
    if (!MERCHANT_INPUT_NAME.test(lastPart)) continue;
    if (isInsideQuotationMarks(text.original, match.index ?? 0, match[0].length)) continue;
    violations.push({
      message: `${match[0]} looks like merchant input in running text, without quotation marks.`,
      fixHint: `Put it in quotation marks: “${match[0]}”.`,
    });
  }
  return violations;
};

const SCARY_TERM_PATTERN = buildWordPattern(ERROR_SCARY_TERMS);
const ERROR_CODE_PATTERNS = [
  /\b(?:error|code|status|http)\s*[:#]?\s*[45]\d\d\b/gi,
  /\b[45]\d\d\s+(?:error|bad|forbidden|not found|internal)/gi,
  /\bERR_[A-Z0-9_]+\b/g,
  /\bE(?:CONNREFUSED|CONNRESET|TIMEDOUT|NOTFOUND|ACCES|NOENT)\b/g,
  /\b0x[\da-f]{3,}\b/gi,
];
const PROGRAMMING_VALUES = /\b(?:null|undefined|NaN)\b/g;

export const checkScaryErrorWords: CopyCheck = ({ text, role }) => {
  if (!ROLES_THAT_CARRY_ERRORS.includes(role)) return [];
  const scaryWords = [...text.withoutQuotes.matchAll(SCARY_TERM_PATTERN)].map((match) => ({
    message: `"${match[0]}" is a scary or technical word for an error.`,
    fixHint: "Say what happened and how to fix it in plain words: \"Product weight needs to be positive. Change the weight to 0 or more and try again.\"",
  }));
  const codes = [
    ...ERROR_CODE_PATTERNS.flatMap((pattern) => [...text.original.matchAll(pattern)]),
    ...text.withoutQuotes.matchAll(PROGRAMMING_VALUES),
  ].map((match) => ({
    message: `"${match[0]}" is an error code or a raw value.`,
    fixHint: "Remove it. Show an error code only when merchants know it and it helps them fix the problem.",
  }));
  return [...scaryWords, ...codes];
};

const IDIOM_PATTERN = buildWordPattern(ERROR_IDIOMS);
const EMOTICON = /(?<!\w)[:;]-?[)(DP](?!\w)/g;

export const checkHumourAndIdioms: CopyCheck = ({ text, role }) => {
  if (!ROLES_THAT_CARRY_ERRORS.includes(role)) return [];
  return [...text.withoutQuotes.matchAll(IDIOM_PATTERN), ...text.withoutQuotes.matchAll(EMOTICON)].map((match) => ({
    message: `"${match[0]}" is humour or an idiom that may not translate.`,
    fixHint: "Use plain, literal words that translate well. Say what happened and how to fix it.",
  }));
};
