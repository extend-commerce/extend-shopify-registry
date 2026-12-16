import { describe, expect, it } from "vitest";

import { readSearchWords } from "./read-search-words";

describe("reading the free-text words of a Shopify search query", () => {
  it("leaves out field filters and keeps the words staff typed", () => {
    expect(readSearchWords("status:active published_status:pos-published canvas tote")).toEqual([
      { text: "canvas", isPrefix: false },
      { text: "tote", isPrefix: false },
    ]);
  });

  it("reads a trailing star as a prefix", () => {
    expect(readSearchWords("canvas to*")).toEqual([
      { text: "canvas", isPrefix: false },
      { text: "to", isPrefix: true },
    ]);
  });

  it("keeps an escaped colon, star and parenthesis as part of the word", () => {
    expect(readSearchWords("title\\:red \\*sale\\* \\(a\\)")).toEqual([
      { text: "title:red", isPrefix: false },
      { text: "*sale*", isPrefix: false },
      { text: "(a)", isPrefix: false },
    ]);
  });

  it("reads an escaped leading hyphen as a word and a bare one as a negation", () => {
    expect(readSearchWords("\\-5 -red")).toEqual([{ text: "-5", isPrefix: false }]);
  });

  it("reads a quoted connective as a word and an unquoted one as syntax", () => {
    expect(readSearchWords('"AND" tote AND OR')).toEqual([
      { text: "and", isPrefix: false },
      { text: "tote", isPrefix: false },
    ]);
  });

  it("returns no words for a query with filters only", () => {
    expect(readSearchWords("status:active")).toEqual([]);
  });
});
