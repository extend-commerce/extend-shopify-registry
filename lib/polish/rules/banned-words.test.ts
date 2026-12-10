import { describe, expect, it } from "vitest";

import { parseBannedWords, renderBannedWordsMarkdown } from "./banned-words";

const BANNED_WORDS_JSON = JSON.stringify({
  words: [
    { term: "leverage", replacement: "use" },
    { term: "emoji", kind: "emoji", replacement: "Use words.", note: "Any emoji character." },
  ],
});

describe("parseBannedWords", () => {
  it("treats an entry as a word unless it says otherwise", () => {
    const [leverage, emoji] = parseBannedWords(BANNED_WORDS_JSON);

    expect(leverage.kind).toBe("word");
    expect(emoji.kind).toBe("emoji");
  });

  it("rejects an entry with no suggested replacement", () => {
    const json = JSON.stringify({ words: [{ term: "leverage" }] });

    expect(() => parseBannedWords(json)).toThrow();
  });

  it("rejects an empty list", () => {
    expect(() => parseBannedWords(JSON.stringify({ words: [] }))).toThrow();
  });
});

describe("renderBannedWordsMarkdown", () => {
  it("lists each term with its replacement and note", () => {
    const rendered = renderBannedWordsMarkdown(parseBannedWords(BANNED_WORDS_JSON));

    expect(rendered).toContain("- leverage: use");
    expect(rendered).toContain("- emoji: Use words. Any emoji character.");
  });
});
