import { beforeEach, describe, expect, it, vi } from "vitest";

import { RULE_TOPICS } from "./rules/schema";

const state = vi.hoisted(() => ({ hasPosChecklists: false }));

function buildRulesFile(rules: { id: string; surfaces?: string }[]): string {
  const blocks = rules.map(
    (rule) =>
      `## ${rule.id}\n\n- Check: lint\n${rule.surfaces ? `- Surfaces: ${rule.surfaces}\n` : ""}- Rule: Rule ${rule.id}.\n- Reason: Because.\n- Source: [Docs](https://shopify.dev/docs)\n`,
  );
  return `# Rules\n\nIntro.\n\n${blocks.join("\n")}`;
}

const FILES_BY_TOPIC: Record<string, string> = {
  copy: buildRulesFile([{ id: "GRM-02" }, { id: "CON-01", surfaces: "admin, pos" }]),
  forms: buildRulesFile([{ id: "FRM-01" }, { id: "POS-FRM-01", surfaces: "pos" }]),
};

vi.mock("./built-registry", () => ({
  readBuiltRulesMarkdown: (topic: string) => FILES_BY_TOPIC[topic] ?? buildRulesFile([{ id: "LAY-01" }]),
  readBuiltBannedWordsJson: () => JSON.stringify({ words: [{ term: "seamlessly", replacement: "Remove it." }] }),
  hasBuiltChecklists: (surface: string) => surface === "admin" || state.hasPosChecklists,
  readBuiltChecklistsMarkdown: () => "# Checklists\n\nIntro.\n\n## Copy checklist\n\n1. Q?\n\n## Design checklist\n\n1. Q?\n",
}));

const { getRules } = await import("./get-rules");

beforeEach(() => {
  state.hasPosChecklists = false;
});

describe("getRules for a surface", () => {
  it("returns only the rules that list the surface, shared rules included", () => {
    const markdown = getRules("copy", "pos");

    expect(markdown).toContain("## CON-01");
    expect(markdown).not.toContain("## GRM-02");
  });

  it("keeps the banned words with the copy rules for POS, because the list is shared", () => {
    expect(getRules("copy", "pos")).toContain("- seamlessly:");
  });

  it("returns the admin rules for a shared topic without the POS ones", () => {
    const markdown = getRules("forms", "admin");

    expect(markdown).toContain("## FRM-01");
    expect(markdown).not.toContain("POS-FRM-01");
  });

  it("never prints the Surfaces line", () => {
    expect(getRules("copy", "pos")).not.toContain("Surfaces");
  });

  it("names the topics that do have rules when the asked topic has none for the surface", () => {
    expect(getRules("layout", "pos")).toBe(
      'There are no pos rules for the topic "layout". Topics with pos rules: copy, forms.\n',
    );
  });

  it("lists checklists among the topics once the surface has them", () => {
    state.hasPosChecklists = true;

    expect(getRules("layout", "pos")).toContain("Topics with pos rules: copy, forms, checklists.");
  });

  it("returns the checklists of a surface that has them", () => {
    state.hasPosChecklists = true;

    expect(getRules("checklists", "pos")).toContain("## Copy checklist");
  });

  it("answers for every topic with either rules or the message, never an empty string", () => {
    for (const topic of RULE_TOPICS) expect(getRules(topic, "pos")).not.toBe("");
  });

  it("says none yet for checkout and customer account, which have no rules and no checklists", () => {
    expect(getRules("copy", "checkout")).toBe(
      'There are no checkout rules for the topic "copy". Topics with checkout rules: none yet.\n',
    );
    expect(getRules("checklists", "customer-account")).toBe(
      'There are no customer-account rules for the topic "checklists". Topics with customer-account rules: none yet.\n',
    );
  });
});
