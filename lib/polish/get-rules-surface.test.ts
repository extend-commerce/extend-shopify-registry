import { describe, expect, it, vi } from "vitest";

import { RULE_TOPICS } from "./rules/schema";

function buildRulesFile(rules: { id: string; surfaces?: string }[]): string {
  const blocks = rules.map(
    (rule) =>
      `## ${rule.id}\n\n- Check: lint\n${rule.surfaces ? `- Surfaces: ${rule.surfaces}\n` : ""}- Rule: Rule ${rule.id}.\n- Reason: Because.\n- Source: [Docs](https://shopify.dev/docs)\n`,
  );
  return `# Rules\n\nIntro.\n\n${blocks.join("\n")}`;
}

const FILES_BY_TOPIC: Record<string, string> = {
  copy: buildRulesFile([{ id: "GRM-02" }, { id: "CON-01", surfaces: "admin" }]),
};

vi.mock("./built-registry", () => ({
  readBuiltRulesMarkdown: (topic: string) => FILES_BY_TOPIC[topic] ?? buildRulesFile([{ id: "LAY-01" }]),
  readBuiltBannedWordsJson: () => JSON.stringify({ words: [{ term: "seamlessly", replacement: "Remove it." }] }),
  hasBuiltChecklists: (surface: string) => surface === "admin",
  readBuiltChecklistsMarkdown: () => "# Checklists\n\nIntro.\n\n## Copy checklist\n\n1. Q?\n\n## Design checklist\n\n1. Q?\n",
}));

const { getRules } = await import("./get-rules");

describe("getRules for a surface", () => {
  it("returns the admin rules, with or without a Surfaces line", () => {
    const markdown = getRules("copy", "admin");

    expect(markdown).toContain("## GRM-02");
    expect(markdown).toContain("## CON-01");
  });

  it("never prints the Surfaces line", () => {
    expect(getRules("copy", "admin")).not.toContain("Surfaces");
  });

  it("answers for every topic with rules, never an empty string", () => {
    for (const topic of RULE_TOPICS) expect(getRules(topic, "admin")).not.toBe("");
  });
});
