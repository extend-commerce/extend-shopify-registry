import { describe, expect, it } from "vitest";

import { parseRulesMarkdown } from "./parse-rules";

const COPY_FILE = `# Copy rules

Rules for the words in the interface.

Check types: lint, review, measure.

## GRM-02

- Check: lint
- Rule: Sentence case for headings.
- Reason: Shopify's grammar guidelines say so.
- Source: [Grammar](https://shopify.dev/grammar), [Voice](https://shopify.dev/voice)

## GRM-11

- Check: review
- Rule: No ampersands.
- Reason: Plain words read better.
- Source: [Grammar](https://shopify.dev/grammar)
`;

describe("parseRulesMarkdown", () => {
  it("returns each rule with its ID, topic, check type, text, reason and sources", () => {
    const { rules } = parseRulesMarkdown(COPY_FILE, "copy");

    expect(rules).toHaveLength(2);
    expect(rules[0]).toEqual({
      id: "GRM-02",
      topic: "copy",
      check: "lint",
      surfaces: ["admin"],
      text: "Sentence case for headings.",
      reason: "Shopify's grammar guidelines say so.",
      sources: [
        { label: "Grammar", url: "https://shopify.dev/grammar" },
        { label: "Voice", url: "https://shopify.dev/voice" },
      ],
    });
  });

  it("keeps the text between the title and the first rule as the intro", () => {
    const { intro } = parseRulesMarkdown(COPY_FILE, "copy");

    expect(intro).toBe(
      "Rules for the words in the interface.\n\nCheck types: lint, review, measure.",
    );
  });

  it("names the rule that is missing its reason", () => {
    const withoutReason = COPY_FILE.replace(/- Reason: Plain words read better.\n/, "");

    expect(() => parseRulesMarkdown(withoutReason, "copy")).toThrow(/GRM-11/);
  });

  it("rejects a check type that is not lint, review or measure", () => {
    const badCheck = COPY_FILE.replace("Check: review", "Check: guess");

    expect(() => parseRulesMarkdown(badCheck, "copy")).toThrow(/GRM-11/);
  });

  it("rejects a rule with no source link", () => {
    const noSource = COPY_FILE.replace(/- Source: \[Grammar\]\(https:\/\/shopify.dev\/grammar\)\n$/, "- Source: none\n");

    expect(() => parseRulesMarkdown(noSource, "copy")).toThrow(/GRM-11/);
  });

  it("reads the Surfaces line after the Check line", () => {
    const shared = COPY_FILE.replace("- Check: lint\n", "- Check: lint\n- Surfaces: admin, pos\n");

    expect(parseRulesMarkdown(shared, "copy").rules.map((rule) => rule.surfaces)).toEqual([["admin", "pos"], ["admin"]]);
  });

  it("reads a rule for POS only", () => {
    const posOnly = COPY_FILE.replace("- Check: review\n", "- Check: review\n- Surfaces: pos\n");

    expect(parseRulesMarkdown(posOnly, "copy").rules[1].surfaces).toEqual(["pos"]);
  });

  it("treats a rule with no Surfaces line as admin only", () => {
    expect(parseRulesMarkdown(COPY_FILE, "copy").rules.map((rule) => rule.surfaces)).toEqual([["admin"], ["admin"]]);
  });

  it("names the rule whose Surfaces line holds a surface that does not exist", () => {
    const unknown = COPY_FILE.replace("- Check: lint\n", "- Check: lint\n- Surfaces: admin, storefront\n");

    expect(() => parseRulesMarkdown(unknown, "copy")).toThrow(/GRM-02/);
  });

  it("reads a POS rule ID", () => {
    const posRule = COPY_FILE.replace("## GRM-11", "## POS-TGT-11");

    expect(parseRulesMarkdown(posRule, "copy").rules[1].id).toBe("POS-TGT-11");
  });

  it("keeps a heading that is not a rule ID inside the rule above it", () => {
    const withNote = COPY_FILE.replace("- Rule: No ampersands.", "## A note\n- Rule: No ampersands.");

    expect(parseRulesMarkdown(withNote, "copy").rules).toHaveLength(2);
  });
});
