import { describe, expect, it } from "vitest";

import { readBuiltBannedWordsJson } from "../built-registry";
import { parseBannedWords } from "../rules/banned-words";
import { appWordListSchema } from "./app-word-list";
import { findCopyProblems } from "./find-copy-problems";

const bannedWords = parseBannedWords(readBuiltBannedWordsJson());
const STRING_COUNT = 1000;
const TIME_LIMIT_MILLISECONDS = 2000;

function measureMilliseconds(texts: string[], appWordList?: unknown): number {
  const startedAt = performance.now();
  findCopyProblems({
    strings: texts.map((text) => ({ text })),
    bannedWords,
    appWordList: appWordList === undefined ? undefined : appWordListSchema.parse(appWordList),
  });
  return performance.now() - startedAt;
}

describe("findCopyProblems on worst-case input", () => {
  it("checks 1000 strings of 2000 characters against a 500-term, 50-synonym word list", () => {
    const terms = Array.from({ length: 500 }, (_, termIndex) => ({
      preferred: `preferred term ${termIndex}`,
      synonyms: Array.from({ length: 50 }, (_, synonymIndex) => `synonym ${termIndex} ${synonymIndex}`),
    }));
    const texts = Array.from({ length: STRING_COUNT }, () => "lorem ipsum dolor sit amet ".repeat(75).slice(0, 2000));

    expect(measureMilliseconds(texts, { terms })).toBeLessThan(TIME_LIMIT_MILLISECONDS);
  });

  it("checks 1000 strings of unclosed anchor tags", () => {
    const texts = Array.from({ length: STRING_COUNT }, () => "<a ".repeat(700));

    expect(measureMilliseconds(texts)).toBeLessThan(TIME_LIMIT_MILLISECONDS);
  });

  it("checks 1000 strings of unclosed bold tags", () => {
    const texts = Array.from({ length: STRING_COUNT }, () => "<b>".repeat(700));

    expect(measureMilliseconds(texts)).toBeLessThan(TIME_LIMIT_MILLISECONDS);
  });

  it("checks 1000 strings of 1.1.1... runs", () => {
    const texts = Array.from({ length: STRING_COUNT }, () => "1.".repeat(1000));

    expect(measureMilliseconds(texts)).toBeLessThan(TIME_LIMIT_MILLISECONDS);
  });

  it.each(["<a >", "<a ", "<b>", "[a](", "[[", "1."])(
    "checks one 200,000-character string of %j repeated",
    (unit) => {
      expect(measureMilliseconds([unit.repeat(200_000 / unit.length)])).toBeLessThan(TIME_LIMIT_MILLISECONDS);
    },
  );
});
