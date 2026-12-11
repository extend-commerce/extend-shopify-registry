import { describe, expect, it } from "vitest";

import { getRules } from "./get-rules";
import { RULE_TOPICS } from "./rules/schema";

const SAMPLE_RULE_ID_BY_TOPIC = {
  copy: "GRM-02",
  design: "DES-04",
  layout: "LAY-01",
  tables: "TAB-01",
  forms: "FRM-01",
  errors: "ERR-01",
  "empty states": "EMP-01",
  onboarding: "ONB-01",
} as const;

describe("getRules", () => {
  it.each(RULE_TOPICS)("returns the %s rules with ID, check type, reason and source", (topic) => {
    const markdown = getRules(topic);
    const sampleId = SAMPLE_RULE_ID_BY_TOPIC[topic];
    const sampleRule = markdown.slice(markdown.indexOf(`## ${sampleId}`)).split("\n## ")[0];

    expect(markdown).toContain(`## ${sampleId}`);
    expect(sampleRule).toMatch(/- Check: (lint|review|measure)/);
    expect(sampleRule).toMatch(/- Reason: .+/);
    expect(sampleRule).toMatch(/- Source: \[.+\]\(https:\/\/.+\)/);
  });

  it("returns only the rules of the topic that was asked for", () => {
    expect(getRules("forms")).not.toContain("## GRM-02");
  });

  it("lists the banned words with the copy rules", () => {
    const markdown = getRules("copy");

    expect(markdown).toContain("## Banned words");
    expect(markdown).toContain("- seamlessly:");
  });

  it("returns the copy and design questions for checklists", () => {
    const markdown = getRules("checklists");

    expect(markdown).toContain("## Copy checklist");
    expect(markdown).toContain("12. Does it still read right with long names, and with zero, one and many items?");
    expect(markdown).toContain("## Design checklist");
    expect(markdown).toContain("10. Do our custom pieces look like they belong next to Shopify's components?");
  });

  it("answers for admin when asked for admin", () => {
    expect(getRules("forms", "admin")).toBe(getRules("forms"));
    expect(getRules("checklists", "admin")).toBe(getRules("checklists"));
  });

  it("says there are no POS rules in a topic yet, and that no topic has any", () => {
    const markdown = getRules("copy", "pos");

    expect(markdown).toBe('There are no pos rules for the topic "copy". Topics with pos rules: none yet.\n');
  });

  it("says there are no POS checklists yet", () => {
    expect(getRules("checklists", "pos")).toContain('There are no pos rules for the topic "checklists".');
  });
});
