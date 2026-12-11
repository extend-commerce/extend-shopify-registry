export type Word = { word: string; index: number; isSentenceStart: boolean };

const WORD_PATTERN = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;
const SENTENCE_END = /[.!?\n]/;

export function getWords(text: string): Word[] {
  const words: Word[] = [];
  for (const match of text.matchAll(WORD_PATTERN)) {
    const index = match.index ?? 0;
    words.push({ word: match[0], index, isSentenceStart: isAtSentenceStart(text, index) });
  }
  return words;
}

function isAtSentenceStart(text: string, index: number): boolean {
  for (let position = index - 1; position >= 0; position -= 1) {
    const character = text[position];
    if (/\s/.test(character)) continue;
    return SENTENCE_END.test(character);
  }
  return true;
}

export function countWords(text: string): number {
  return getWords(text).length;
}

// Keeps dots that are not sentence ends: decimals, abbreviations and initialisms.
const NON_TERMINAL_DOT = "\u0001";

export function splitSentences(text: string): string[] {
  const protectedText = text
    .replace(/(\d)\.(?=\d)/g, `$1${NON_TERMINAL_DOT}`)
    .replace(/\b(?:e\.g|i\.e|etc|vs|inc|ltd|approx|st|mr|mrs|ms|dr|u\.s|a\.m|p\.m)\./gi, (match) =>
      match.replace(/\./g, NON_TERMINAL_DOT),
    )
    .replace(/\.{2,}|…/g, NON_TERMINAL_DOT);
  return protectedText
    .split(/(?<=[.!?])["”’)]*\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

export function endsWithPeriod(text: string): boolean {
  return /\.["”’)]*\s*$/.test(text) && !/\.{2,}\s*$/.test(text);
}

export function matchCapitalisation(model: string, replacement: string): string {
  if (/^[A-Z]/.test(model)) return `${replacement[0].toUpperCase()}${replacement.slice(1)}`;
  const hasOtherCapitals = /[A-Z]/.test(replacement.slice(1));
  return hasOtherCapitals ? replacement : `${replacement[0].toLowerCase()}${replacement.slice(1)}`;
}
