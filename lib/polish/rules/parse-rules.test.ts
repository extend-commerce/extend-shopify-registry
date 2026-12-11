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
});
