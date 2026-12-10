import { describe, expect, it } from "vitest";

import { readBuiltBannedWordsJson } from "../built-registry";
import { parseBannedWords } from "../rules/banned-words";
import { appWordListSchema } from "./app-word-list";
import { createScrubber } from "./scrub-text";
import { findAppWordSynonyms, findBannedWords } from "./word-list-checks";

const bannedWords = parseBannedWords(readBuiltBannedWordsJson());
const scrub = createScrubber([]);

function findBanned(text: string): string[] {
  return findBannedWords(scrub(text), bannedWords).map((violation) => violation.message);
}

describe("findBannedWords", () => {
  it.each(bannedWords.filter((word) => word.kind === "word"))("flags $term with its suggested replacement", (bannedWord) => {
    const violations = findBannedWords(scrub(bannedWord.term), bannedWords);

    expect(violations).toHaveLength(1);
    expect(violations[0].message).toContain(bannedWord.term);
    expect(violations[0].fixHint).toContain(bannedWord.replacement.replace(/\.$/, ""));
  });

  it("flags an emoji", () => {
    expect(findBanned("Launch day 🚀")).toEqual(["The emoji 🚀 is on the banned word list."]);
  });

  it("does not flag the copyright sign, the trademark sign or an arrow", () => {
    expect(findBanned("© Acme™ Orders → Details")).toEqual([]);
  });

  it.each(["Unlocking features", "Unlocked", "It elevates sales", "We leveraged data", "Empowering merchants"])(
    "flags the other forms of a banned word in %j",
    (text) => {
      expect(findBanned(text)).toHaveLength(1);
    },
  );

  it("ignores a banned word the merchant typed between quotation marks", () => {
    expect(findBanned("Delete “Unlock the power”")).toEqual([]);
  });

  it("ignores a banned word inside a code identifier", () => {
    expect(findBanned("Call `unlock` or unlock_all")).toEqual([]);
  });

  it("flags \"Something went wrong\" on its own or with generic advice", () => {
    expect(findBanned("Something went wrong")).toHaveLength(1);
    expect(findBanned("Something went wrong. Please try again later")).toHaveLength(1);
    expect(findBanned("Oops, something went wrong")).toHaveLength(2);
  });

  it("accepts \"Something went wrong\" when a reason follows", () => {
    expect(findBanned("Something went wrong while saving. The price is missing")).toEqual([]);
  });
});

describe("findAppWordSynonyms", () => {
  const appWordList = appWordListSchema.parse({
    terms: [
      { preferred: "price list", synonyms: ["rate card", "tariff"] },
      { preferred: "image", synonyms: ["photo"] },
    ],
  });

  it("flags a synonym and suggests the preferred term", () => {
    const [violation] = findAppWordSynonyms(scrub("Add a rate card"), appWordList);

    expect(violation.message).toBe('"rate card" is a synonym. The app word list prefers "price list".');
    expect(violation.fixHint).toContain('Write "price list"');
  });

  it("flags a plural synonym and keeps the capital letter", () => {
    const [violation] = findAppWordSynonyms(scrub("Photos load slowly"), appWordList);

    expect(violation.fixHint).toContain('Write "Image"');
  });

  it("flags every synonym in the text", () => {
    expect(findAppWordSynonyms(scrub("Tariff and photo"), appWordList)).toHaveLength(2);
  });

  it("accepts the preferred term, even when a synonym is part of it", () => {
    const listWithOverlap = appWordListSchema.parse({ terms: [{ preferred: "price list", synonyms: ["list"] }] });

    expect(findAppWordSynonyms(scrub("Edit the price list"), listWithOverlap)).toEqual([]);
  });

  it("ignores a synonym the merchant typed between quotation marks", () => {
    expect(findAppWordSynonyms(scrub("Delete “Rate card 1”"), appWordList)).toEqual([]);
  });

  it("flags nothing without an app word list", () => {
    expect(findAppWordSynonyms(scrub("Add a rate card"), undefined)).toEqual([]);
  });
});
