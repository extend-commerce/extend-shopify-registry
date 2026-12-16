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

  describe("for the POS surface", () => {
    it("flags OK and Submit as button text with POS-ACT-01", () => {
      const markdown = checkCopy({
        strings: [
          { text: "OK", role: "button" },
          { text: "submit", role: "button" },
          { text: "Save customer", role: "button" },
        ],
        surface: "pos",
      });

      expect(markdown).toContain("2 of 3 strings have problems");
      expect(markdown).toContain("POS-ACT-01");
      expect(markdown).toContain("Name the action: Save customer, Process payment.");
      expect(markdown).toContain("No problems in string 3.");
    });

    it("flags Saved successfully through the banned word list", () => {
      const markdown = checkCopy({ strings: [{ text: "Saved successfully", role: "toast" }], surface: "pos" });

      expect(markdown).toContain("BANNED-WORD");
    });

    it("flags a Title Case heading with GRM-02", () => {
      const markdown = checkCopy({ strings: [{ text: "Create Purchase Order", role: "heading" }], surface: "pos" });

      expect(markdown).toContain("GRM-02");
    });

    it("skips the link checks, because the rules behind them are admin only", () => {
      const strings = [{ text: "Click here", role: "button" as const }];

      expect(checkCopy({ strings, surface: "admin" })).toContain("CON-09");
      expect(checkCopy({ strings, surface: "pos" })).not.toContain("CON-09");
    });
  });

  it("names the POS surface in the checklist reminder of a clean POS check", () => {
    const markdown = checkCopy({ strings: [{ text: "Save customer", role: "button" }], surface: "pos" });

    expect(markdown).toContain('get_rules with topic "checklists" and surface "pos"');
  });

  it("keeps the plain checklist reminder for admin", () => {
    const markdown = checkCopy({ strings: [{ text: "Save customer", role: "button" }], surface: "admin" });

    expect(markdown).toContain('call get_rules with topic "checklists".');
    expect(markdown).not.toContain('surface "pos"');
  });

  it("does not run the POS button check for admin", () => {
    const markdown = checkCopy({ strings: [{ text: "OK", role: "button" }] });

    expect(markdown).not.toContain("POS-ACT-01");
  });
});
