import { KNOWN_NAMES } from "./word-lists";

// Replaces every span a check must not judge. One private-use character stands in
// for each span, so words and punctuation around it keep their order.
export const MASK = "";

export type ScrubbedText = {
  original: string;
  // Code, URLs, emails, placeholders and markup removed.
  withoutCode: string;
  // Also without text the merchant typed, which sits between quotation marks.
  withoutQuotes: string;
  // Also without product and brand names, which keep their own capitals.
  withoutNames: string;
};

const CODE_PATTERNS: RegExp[] = [
  /`[^`\n]*`/g,
  /https?:\/\/\S+|www\.\S+/g,
  /(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  /\{\{[^}]*\}\}|\$\{[^}]*\}|\{[^{}\n]*\}/g,
  /<\/?[A-Za-z][\w:-]*(?:\s[^<>]*)?\/?>/g,
  /&(?:#\d+|#x[\da-f]+|[a-z]+);/gi,
  /\b[a-z][\w-]+(?:\.[a-z][\w-]+)+\b/g,
  /\b[a-z]+(?:[A-Z][a-z0-9]*)+\b/g,
  /\b[a-z0-9]+(?:_[a-z0-9]+)+\b/g,
  /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g,
  /--[a-z][\w-]*/g,
  /(?<=^|\s)\.{0,2}\/[\w./-]+/g,
];

const QUOTE_PATTERNS: RegExp[] = [/“[^“”\n]*”/g, /"[^"\n]*"/g];

function maskMatches(text: string, patterns: RegExp[]): string {
  return patterns.reduce((masked, pattern) => masked.replace(pattern, MASK), text);
}

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildNamePattern(names: string[]): RegExp | undefined {
  if (names.length === 0) return undefined;
  const alternatives = [...names]
    .sort((first, second) => second.length - first.length)
    .map(escapeForRegExp)
    .join("|");
  return new RegExp(`(?<![A-Za-z])(?:${alternatives})(?![A-Za-z])`, "g");
}

export function createScrubber(properNouns: readonly string[]): (text: string) => ScrubbedText {
  const namePattern = buildNamePattern([...KNOWN_NAMES, ...properNouns]);
  return (text) => {
    const withoutCode = maskMatches(text, CODE_PATTERNS);
    const withoutQuotes = maskMatches(withoutCode, QUOTE_PATTERNS);
    const withoutNames = namePattern ? withoutQuotes.replace(namePattern, MASK) : withoutQuotes;
    return { original: text, withoutCode, withoutQuotes, withoutNames };
  };
}

export function findPlaceholderNames(text: string): string[] {
  const names: string[] = [];
  for (const match of text.matchAll(/\{\{\s*([\w.]+)\s*\}\}|\$\{\s*([\w.]+)\s*\}|\{\s*([\w.]+)\s*\}/g)) {
    names.push(match[1] ?? match[2] ?? match[3] ?? "");
  }
  return names;
}
