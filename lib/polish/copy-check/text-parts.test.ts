import { describe, expect, it } from "vitest";

import { getWords, matchCapitalisation, splitSentences } from "./text-parts";

describe("getWords", () => {
  it("marks the first word of each sentence", () => {
    const words = getWords("Add tags. Then save it");

    expect(words.map((word) => [word.word, word.isSentenceStart])).toEqual([
      ["Add", true],
      ["tags", false],
      ["Then", true],
      ["save", false],
      ["it", false],
    ]);
  });

  it("keeps an apostrophe inside a word", () => {
    expect(getWords("You can’t undo it").map((word) => word.word)).toEqual(["You", "can’t", "undo", "it"]);
  });
});

describe("splitSentences", () => {
  it.each([
    ["Product saved", 1],
    ["Product saved. Add a title", 2],
    ["Weight is 0.5 kg", 1],
    ["Use tags, e.g. gifts, to group products", 1],
    ["Loading... almost done", 1],
    ["Line one\nLine two", 2],
    ["Is it ready? Yes!", 2],
  ])("counts the sentences in %j", (text, expectedCount) => {
    expect(splitSentences(text)).toHaveLength(expectedCount);
  });
});

describe("matchCapitalisation", () => {
  it.each([
    ["Cancelled", "canceled", "Canceled"],
    ["cancelled", "canceled", "canceled"],
    ["postcode", "ZIP code", "ZIP code"],
  ])("writes %j as %j in the same case", (model, replacement, expected) => {
    expect(matchCapitalisation(model, replacement)).toBe(expected);
  });
});
