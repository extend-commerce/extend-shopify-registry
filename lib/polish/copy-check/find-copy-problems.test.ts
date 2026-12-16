import { describe, expect, it } from "vitest";

import { readBuiltBannedWordsJson } from "../built-registry";
import { parseBannedWords } from "../rules/banned-words";
import { RULE_ID_PATTERN } from "../rules/schema";
import { appWordListSchema } from "./app-word-list";
import { findCopyProblems } from "./find-copy-problems";
import { type CopyRole } from "./types";
import { BANNED_WORD_RULE_ID } from "./word-list-checks";

const bannedWords = parseBannedWords(readBuiltBannedWordsJson());

function findRuleIds(text: string, role?: CopyRole, appWordList?: unknown): string[] {
  const [report] = findCopyProblems({
    strings: [{ text, role }],
    bannedWords,
    appWordList: appWordList === undefined ? undefined : appWordListSchema.parse(appWordList),
  });
  return report.problems.map((problem) => problem.ruleId);
}

describe("findCopyProblems on role-specific rules", () => {
  it("flags a button that does not start with a verb", () => {
    expect(findRuleIds("New order", "button")).toEqual(["ACT-09"]);
  });

  it("flags a full stop in a single sentence of UI copy", () => {
    expect(findRuleIds("Add products to collections so they’re easy to find.", "body")).toEqual(["GRM-07"]);
  });

  it("flags an ellipsis in a placeholder", () => {
    expect(findRuleIds("Start typing to search for files…", "placeholder")).toContain("FRM-16");
  });

  it("flags an ellipsis in loading text", () => {
    expect(findRuleIds("Loading orders...", "body")).toEqual(["WRD-03"]);
  });

  it("flags a search placeholder that is not Search plus the thing", () => {
    expect(findRuleIds("Searching all orders", "placeholder")).toEqual(["WRD-10"]);
  });

  it("accepts a search placeholder that reads Search plus the thing", () => {
    expect(findRuleIds("Search orders", "placeholder")).toEqual([]);
  });

  it("accepts a search placeholder whose thing is a code placeholder", () => {
    expect(findRuleIds("Search ${resource.plural}", "placeholder")).toEqual([]);
  });

  it("flags a heading in title case with GRM-02", () => {
    expect(findRuleIds("Create Purchase Order", "heading")).toEqual(["GRM-02"]);
  });

  it("applies the heading rules only to a heading", () => {
    expect(findRuleIds("Create Purchase Order", "body")).toEqual([]);
  });
});

describe("findCopyProblems on the banned word list and the app word list", () => {
  it("flags a banned word with the banned word list's own ID", () => {
    expect(findRuleIds("Unlock more sales", "button")).toContain("BANNED-WORD");
  });

  it("flags a synonym of an app term with CON-03", () => {
    const appWordList = { terms: [{ preferred: "price list", synonyms: ["rate card"] }] };

    expect(findRuleIds("Add rate card", "button", appWordList)).toEqual(["CON-03"]);
  });

  it("keeps the app's own proper nouns out of the title case check", () => {
    expect(findRuleIds("Connect Order Printer", "button")).toEqual(["GRM-02"]);
    expect(findRuleIds("Connect Order Printer", "button", { properNouns: ["Order Printer"] })).toEqual([]);
  });
});

describe("findCopyProblems on text that must not be flagged", () => {
  const cleanStrings: [string, CopyRole][] = [
    ["Open Shopify POS", "button"],
    ["Set up Shop Pay Installments", "heading"],
    ["Connect Google Analytics", "button"],
    ["Shipping rates for the United States and Canada", "heading"],
    ["Edit “Summer Sale Collection”", "heading"],
    ["Delete “Spring Big Sale 2024” and its 12 variants", "body"],
    ["The productTitle and product_handle fields are required", "body"],
    ["Open product.title in the editor", "body"],
    ["Use the `Unlock` option at https://example.com/Getting-Started", "body"],
    ["Contact support@example.com", "body"],
    ["Order #12345 was placed on Mar 3, 2024 at 9:15 am", "body"],
    ["Search price lists", "placeholder"],
    ["Status: draft", "label"],
    ["Filters (1)", "label"],
    ["Create price list", "button"],
    ["Add your first product", "heading"],
    ["Price list saved", "toast"],
    ["Products couldn’t be loaded. Check your connection and try again", "error"],
    ["2 of 3 selected", "body"],
    ["Fulfillment takes 2–5 business days", "body"],
  ];

  it.each(cleanStrings)("accepts %j as a %s", (text, role) => {
    expect(findRuleIds(text, role)).toEqual([]);
  });
});

describe("findCopyProblems on a whole screen", () => {
  it("reports every string in order, each with its own problems", () => {
    const reports = findCopyProblems({
      strings: [
        { text: "Price Lists", role: "heading" },
        { text: "Create price list", role: "button" },
        { text: "Seamlessly unlock robust pricing!", role: "body" },
      ],
      bannedWords,
    });

    expect(reports.map((report) => report.problems.length > 0)).toEqual([true, false, true]);
    expect(reports[2].problems.map((problem) => problem.ruleId)).toEqual([
      "BANNED-WORD",
      "BANNED-WORD",
      "BANNED-WORD",
      "GRM-08",
    ]);
  });

  it("does not repeat the same problem twice in one string", () => {
    const [report] = findCopyProblems({ strings: [{ text: "Unlock unlock unlock", role: "body" }], bannedWords });

    expect(report.problems.map((problem) => problem.message)).toEqual(['"Unlock" is on the banned word list.', '"unlock" is on the banned word list.']);
  });

  it("flags a second Learn more link on the same screen", () => {
    const reports = findCopyProblems({
      strings: [
        { text: "Learn more", role: "button" },
        { text: "Learn more", role: "button" },
      ],
      bannedWords,
    });

    expect(reports.map((report) => report.problems.map((problem) => problem.ruleId))).toEqual([[], ["CON-09"]]);
  });

  it("gives every problem a rule ID, a message and a fix hint", () => {
    const [report] = findCopyProblems({ strings: [{ text: "Zones & rates, e-mail and colour!", role: "heading" }], bannedWords });

    expect(report.problems.length).toBeGreaterThan(3);
    for (const problem of report.problems) {
      expect(problem.ruleId === BANNED_WORD_RULE_ID || RULE_ID_PATTERN.test(problem.ruleId)).toBe(true);
      expect(problem.message).not.toBe("");
      expect(problem.fixHint).not.toBe("");
    }
  });
});
