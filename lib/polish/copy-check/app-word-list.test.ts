import { describe, expect, it } from "vitest";

import { appWordListSchema } from "./app-word-list";

describe("appWordListSchema", () => {
  it("accepts preferred terms with the synonyms they replace", () => {
    const parsed = appWordListSchema.parse({ terms: [{ preferred: "price list", synonyms: ["rate card"] }] });

    expect(parsed.terms).toEqual([{ preferred: "price list", synonyms: ["rate card"] }]);
  });

  it("defaults to no terms and no proper nouns", () => {
    expect(appWordListSchema.parse({})).toEqual({ terms: [], properNouns: [] });
  });

  it("keeps the app's proper nouns", () => {
    expect(appWordListSchema.parse({ properNouns: ["Acme Loyalty"] }).properNouns).toEqual(["Acme Loyalty"]);
  });

  it.each([
    [{ terms: [{ preferred: "price list", synonyms: [] }] }],
    [{ terms: [{ preferred: "", synonyms: ["rate card"] }] }],
    [{ terms: [{ synonyms: ["rate card"] }] }],
    [{ terms: "price list" }],
  ])("rejects %j", (value) => {
    expect(appWordListSchema.safeParse(value).success).toBe(false);
  });
});
