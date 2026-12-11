import { KNOWN_NAMES } from "./word-lists";
import { findPlaceholderNames } from "./scrub-text";
import { countWords } from "./text-parts";
import { type CopyCheck, type RuleViolation } from "./types";

type Span = { text: string; isWholeString: boolean };

const BOLD_PATTERNS = [/\*\*([^*\n]+)\*\*/g, /__([^_\n]+)__/g];

// Brackets and parentheses are left out of the text and the address so that an unclosed "[a](" cannot rescan the line.
const MARKDOWN_LINK_PATTERN = /\[([^\][\n]+)\]\([^()\n]*\)/g;

const BOLD_TAG_OPENING = /<(?:b|strong)\b/gi;
const BOLD_TAG_CLOSING = /<\/(?:b|strong)>/gi;
const LINK_TAG_OPENING = /<(a|s-link|Link)\b/gi;

const MAXIMUM_BOLD_SPANS = 2;
const MINIMUM_WORDS_IN_A_LINK_SENTENCE = 5;

type TagPair = { text: string; matchedText: string };

function findNextAfter(pattern: RegExp, text: string, from: number): RegExpExecArray | null {
  pattern.lastIndex = from;
  return pattern.exec(text);
}

/**
 * Finds `<tag ...>text</tag>` pairs without a lazy `[\s\S]*?`, which rescans the rest of
 * the string for every unclosed tag. Once one search finds no close, no later tag can find one.
 */
function findTagPairs(original: string, opening: RegExp, getClosing: (openingMatch: RegExpExecArray) => RegExp): TagPair[] {
  const pairs: TagPair[] = [];
  let position = 0;
  for (;;) {
    const open = findNextAfter(opening, original, position);
    if (!open) break;
    const openEnd = original.indexOf(">", open.index + open[0].length);
    if (openEnd === -1) break;
    const close = findNextAfter(getClosing(open), original, openEnd + 1);
    if (!close) break;
    const end = close.index + close[0].length;
    pairs.push({ text: original.slice(openEnd + 1, close.index), matchedText: original.slice(open.index, end) });
    position = end;
  }
  return pairs;
}

function findBoldTagPairs(original: string): TagPair[] {
  return findTagPairs(original, BOLD_TAG_OPENING, () => BOLD_TAG_CLOSING);
}

function findLinkTagPairs(original: string): TagPair[] {
  return findTagPairs(original, LINK_TAG_OPENING, (open) => new RegExp(`</${open[1]}>`, "gi"));
}

function findPatternPairs(original: string, pattern: RegExp, textGroup: number): TagPair[] {
  return [...original.matchAll(pattern)].map((match) => ({ text: match[textGroup] ?? "", matchedText: match[0] }));
}

function toSpans(original: string, pairs: TagPair[]): Span[] {
  const trimmed = original.trim();
  return pairs.map((pair) => ({ text: pair.text, isWholeString: pair.matchedText === trimmed }));
}

function findBoldSpans(original: string): Span[] {
  const pairs = [
    ...BOLD_PATTERNS.flatMap((pattern) => findPatternPairs(original, pattern, 1)),
    ...findBoldTagPairs(original),
  ];
  return toSpans(original, pairs);
}

function findLinks(original: string): Span[] {
  return toSpans(original, [...findPatternPairs(original, MARKDOWN_LINK_PATTERN, 1), ...findLinkTagPairs(original)]);
}

function isMerchantInput(boldText: string): boolean {
  const trimmed = boldText.trim();
  const isQuoted = /^(?:“[^”]*”|"[^"]*")$/.test(trimmed);
  return isQuoted || findPlaceholderNames(trimmed).length > 0 || /^\{[^}]*\}$/.test(trimmed);
}

export const checkBold: CopyCheck = ({ text, role, appWordList }) => {
  const spans = findBoldSpans(text.original);
  if (spans.length === 0) return [];
  const violations: RuleViolation[] = [];
  const properNames: readonly string[] = [...KNOWN_NAMES, ...(appWordList?.properNouns ?? [])];
  if (role === "heading" || role === "label" || spans.some((span) => span.isWholeString)) {
    violations.push({
      message: "Bold is used as a heading or a title.",
      fixHint: "Remove the bold. Use the heading component for headings, and no bold on checkbox titles.",
    });
  }
  if (spans.some((span) => properNames.includes(span.text.trim()))) {
    violations.push({
      message: "Bold is on a proper noun.",
      fixHint: "Remove the bold from names of products, brands and people.",
    });
  }
  if (spans.some((span) => isMerchantInput(span.text))) {
    violations.push({
      message: "Bold is on merchant input.",
      fixHint: "Remove the bold. Put merchant input in quotation marks in running text: \"cat shirt\".",
    });
  }
  if (spans.length > MAXIMUM_BOLD_SPANS) {
    violations.push({
      message: `The copy has ${spans.length} bold spans.`,
      fixHint: "Use bold rarely. Keep it for one point that needs strong emphasis.",
    });
  }
  return violations;
};

function normaliseLinkText(linkText: string): string {
  return linkText.toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();
}

function getLinkTexts(original: string, role: string | undefined): string[] {
  const linkTexts = findLinks(original).map((link) => link.text);
  return role === "button" ? [original, ...linkTexts] : linkTexts;
}

export const checkLinkText: CopyCheck = ({ text, role, earlierStrings }) => {
  const violations: RuleViolation[] = [];
  const normalisedLinkTexts = getLinkTexts(text.original, role).map(normaliseLinkText);
  if (normalisedLinkTexts.some((linkText) => linkText === "here" || linkText === "click here")) {
    violations.push({
      message: "The link text is \"here\" or \"click here\".",
      fixHint: "Name where the link goes: \"Set up your store with a step-by-step guide\".",
    });
  } else if (role !== "button" && /\bclick here\b/i.test(text.withoutCode)) {
    violations.push({
      message: "The copy tells the merchant to click here.",
      fixHint: "Make the link text name where it goes, and drop \"click here\".",
    });
  }
  const learnMoreCount = (strings: { text: string; role?: string }[]): number =>
    strings.flatMap((string) => getLinkTexts(string.text, string.role)).filter((linkText) => normaliseLinkText(linkText) === "learn more").length;
  const hasLearnMore = normalisedLinkTexts.includes("learn more");
  if (hasLearnMore && learnMoreCount(earlierStrings) > 0) {
    violations.push({
      message: "This is a second \"Learn more\" link in the strings checked.",
      fixHint: "Keep at most one \"Learn more\" link per screen. If these strings are on different screens, say so in the pull request.",
    });
  }
  return violations;
};

function isStandAloneSentence(linkText: string): boolean {
  const trimmed = linkText.trim();
  return /^[A-Z]/.test(trimmed) && /[.!]$/.test(trimmed) && countWords(trimmed) >= MINIMUM_WORDS_IN_A_LINK_SENTENCE;
}

export const checkLinkPunctuation: CopyCheck = ({ text }) =>
  findLinks(text.original)
    .filter((link) => /[.,;:!]\s*$/.test(link.text))
    .filter((link) => !isStandAloneSentence(link.text))
    .map((link) => ({
      message: `The link "${link.text.trim()}" has punctuation inside it.`,
      fixHint: "Move the punctuation outside the link. Only a question mark stays inside, or a link that is a whole sentence.",
    }));

const BULLET_LINE = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/;
const MINIMUM_WORDS_IN_A_FULL_SENTENCE = 4;
const MINIMUM_WORDS_IN_A_LEAD_IN = 3;

function parseList(original: string): { leadIn: string; items: string[] } | undefined {
  const lines = original.split("\n");
  const firstBulletIndex = lines.findIndex((line) => BULLET_LINE.test(line));
  if (firstBulletIndex < 0) return undefined;
  const items = lines
    .slice(firstBulletIndex)
    .map((line) => BULLET_LINE.exec(line)?.[1])
    .filter((item): item is string => item !== undefined);
  return { leadIn: lines.slice(0, firstBulletIndex).join(" ").trim(), items };
}

export const checkListForm: CopyCheck = ({ text }) => {
  const list = parseList(text.original);
  if (!list) return [];
  const violations: RuleViolation[] = [];
  if (list.leadIn && (!/:$/.test(list.leadIn) || countWords(list.leadIn) < MINIMUM_WORDS_IN_A_LEAD_IN)) {
    violations.push({
      message: "The list lead-in is not a full sentence ending with a colon.",
      fixHint: "Introduce the list with a full sentence and a colon, such as \"Using Shopify Payments provides the following benefits:\".",
    });
  }
  const lowercaseItems = list.items.filter((item) => /^[a-z]/.test(item));
  if (lowercaseItems.length > 0) {
    violations.push({
      message: `A list item starts with a lowercase letter: "${lowercaseItems[0]}".`,
      fixHint: "Start every list item with a capital letter.",
    });
  }
  if (list.items.some((item) => /[,;]\s*$/.test(item))) {
    violations.push({
      message: "A list item ends with a comma or semicolon.",
      fixHint: "Remove the trailing comma or semicolon from every item.",
    });
  }
  const hasSingleWords = list.items.some((item) => countWords(item) === 1);
  const hasFullSentences = list.items.some((item) => countWords(item) >= MINIMUM_WORDS_IN_A_FULL_SENTENCE);
  if (hasSingleWords && hasFullSentences) {
    violations.push({
      message: "The list mixes single words and full sentences.",
      fixHint: "Make every item the same kind: all short labels, or all full sentences.",
    });
  }
  return violations;
};
