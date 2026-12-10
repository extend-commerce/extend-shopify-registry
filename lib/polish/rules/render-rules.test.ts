import { describe, expect, it } from "vitest";

import { parseRulesMarkdown } from "./parse-rules";
import { renderRulesMarkdown } from "./render-rules";

const ERRORS_FILE = `# Errors rules

Rules for errors.

## ERR-03

- Check: review
- Rule: Errors are red and offer a way forward.
- Reason: Built for Shopify requirement 4.2.4. Apps are rejected for breaking it.
- Source: [Alerts](https://shopify.dev/alerts)
`;

describe("renderRulesMarkdown", () => {
  it("writes back exactly the markdown that was parsed", () => {
    const rulesFile = parseRulesMarkdown(ERRORS_FILE, "errors");

    expect(renderRulesMarkdown("errors", rulesFile)).toBe(ERRORS_FILE);
  });

  it("titles the empty states topic with a capital and a space", () => {
    const rendered = renderRulesMarkdown("empty states", { intro: "Intro.", rules: [] });

    expect(rendered.startsWith("# Empty states rules\n")).toBe(true);
  });
});
