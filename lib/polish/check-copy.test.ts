import { describe, expect, it } from "vitest";

import { checkCopy } from "./check-copy";

describe("checkCopy", () => {
  it("reads the built banned word list and the rules, and reports in markdown", () => {
    const markdown = checkCopy({
      strings: [
        { text: "Seamlessly manage Price Lists", role: "heading" },
        { text: "Create price list", role: "button" },
      ],
    });

    expect(markdown).toContain("1 of 2 strings have problems");
    expect(markdown).toContain("BANNED-WORD");
    expect(markdown).toContain("GRM-02");
    expect(markdown).toContain("No problems in string 2.");
  });

  it("flags the app word list's synonyms", () => {
    const markdown = checkCopy({
      strings: [{ text: "Add a rate card", role: "button" }],
      appWordList: { terms: [{ preferred: "price list", synonyms: ["rate card"] }], properNouns: [] },
    });

    expect(markdown).toContain("CON-03");
    expect(markdown).toContain('prefers "price list"');
  });

  it("says there are no copy checks for POS yet, and does not run the admin ones", () => {
    const markdown = checkCopy({ strings: [{ text: "Create Purchase Order", role: "heading" }], surface: "pos" });

    expect(markdown).toContain("No copy checks for the pos surface yet.");
    expect(markdown).not.toContain("GRM-02");
  });
});
