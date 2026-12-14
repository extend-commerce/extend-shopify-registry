import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  readBuiltBannedWordsJson,
  readBuiltChecklistsMarkdown,
  readBuiltRulesMarkdown,
} from "./built-registry";
import { parseBannedWords } from "./rules/banned-words";
import { parseChecklists, renderChecklistsMarkdown } from "./rules/checklists";
import { parseRulesMarkdown } from "./rules/parse-rules";
import { renderRulesMarkdown } from "./rules/render-rules";
import { RULE_TOPICS, type Rule } from "./rules/schema";

const POLISH_SOURCE_DIRECTORY = new URL("../../registry/extend-shopify/polish/", import.meta.url);

function readSource(relativePath: string): string {
  return readFileSync(fileURLToPath(new URL(relativePath, POLISH_SOURCE_DIRECTORY)), "utf8");
}

function readTopicSource(topic: string): string {
  return readSource(`rules/${topic.replace(" ", "-")}.md`);
}

const COPY_QUESTIONS = [
  "Does each heading say what the page or section is for, in plain words?",
  "Does every button and link start with a verb that says exactly what will happen?",
  "Is there one primary action, and is it the most logical next step?",
  "Does every term match the app's word list, with no synonyms for the same thing?",
  "Does every error say what went wrong and how to fix it, sit next to the problem, and stay until it's fixed?",
  'Does each empty state name the cause and the next step, with different copy for "nothing here yet" and "no matches for this filter"?',
  "Is it free of promised or hinted outcomes, like more sales or saved time?",
  'Is it free of feelings and fuss: no telling merchants how they feel, no congratulating routine steps, no "successfully"?',
  "Is every sentence needed?",
  "Does every question we ask the merchant say why we're asking?",
  "Does it sound like the Shopify admin: direct, calm, no jokes, no idioms?",
  "Does it still read right with long names, and with zero, one and many items?",
];

const DESIGN_QUESTIONS = [
  "Does every animation have a purpose tied to something the merchant just did?",
  "Does nothing move on page load, and nothing wiggle or pulse for attention?",
  "Is Shopify's own component used wherever one exists?",
  "Does the page stay still while it loads, with space reserved and nothing jumping?",
  "Does it use Shopify's loading states (loading on tables and buttons, the spinner) before any skeleton?",
  "Can the merchant keep clicking and typing during any animation?",
  "With reduced motion on, does movement stop while colour and fade changes stay?",
  "Does it hold up with worst-case data: long names, empty, one item, 1,000 rows?",
  "Is every long text field set to truncate or wrap on purpose, with numbers never truncated?",
  "Do our custom pieces look like they belong next to Shopify's components?",
];

const BANNED_TERMS = [
  "seamlessly",
  "effortlessly",
  "unlock",
  "elevate",
  "streamline",
  "supercharge",
  "empower",
  "robust",
  "leverage",
  "Oops",
  "Something went wrong",
  "successfully",
  "emoji",
];

function parseAllRules(): Rule[] {
  return RULE_TOPICS.flatMap((topic) => parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules);
}

describe("the built registry files", () => {
  it.each(RULE_TOPICS)("serve the %s rules exactly as the source file says (run pnpm registry:build if this fails)", (topic) => {
    expect(readBuiltRulesMarkdown(topic)).toBe(readTopicSource(topic));
  });

  it("serve the checklists exactly as the source file says", () => {
    expect(readBuiltChecklistsMarkdown()).toBe(readSource("checklists.md"));
  });

  it("serve the banned word list exactly as the source file says", () => {
    expect(readBuiltBannedWordsJson()).toBe(readSource("banned-words.json"));
  });
});

describe("the rules", () => {
  it.each(RULE_TOPICS)("in %s can be written back to the markdown they were read from, without the Surfaces lines", (topic) => {
    const markdown = readBuiltRulesMarkdown(topic);
    const markdownWithoutSurfaces = markdown.replace(/^- Surfaces: .+\n/gm, "");

    expect(renderRulesMarkdown(topic, parseRulesMarkdown(markdown, topic))).toBe(markdownWithoutSurfaces);
  });

  it("are for the admin unless a Surfaces line says otherwise, and POS rules are for POS only", () => {
    const rules = parseAllRules();
    const surfaceListOf = (isPosRule: boolean): Set<string> =>
      new Set(rules.filter((rule) => rule.id.startsWith("POS-") === isPosRule).map((rule) => rule.surfaces.join(",")));

    expect([...surfaceListOf(false)].sort()).toEqual([
      "admin",
      "admin,checkout,customer-account",
      "admin,pos",
      "admin,pos,checkout,customer-account",
      "admin,pos,customer-account",
      "checkout",
      "checkout,customer-account",
      "customer-account",
    ]);
    expect([...surfaceListOf(true)]).toEqual(["pos"]);
  });

  it("have a unique ID each across every topic", () => {
    const ids = parseAllRules().map((rule) => rule.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keep the IDs the Shopify guidelines research gave them", () => {
    const ids = new Set(parseAllRules().map((rule) => rule.id));
    const researchIds = ["GRM-02", "GRM-28", "VOI-13", "CON-10", "ACT-09", "TAB-15", "FRM-01", "ERR-20", "EMP-09", "ONB-11", "LAY-31", "VIS-18", "ACC-10", "BFS-12", "TRU-10", "HOM-09"];

    expect(researchIds.filter((id) => !ids.has(id))).toEqual([]);
  });

  it("put every Shopify guideline rule in the topic a merchant-facing task would look it up under", () => {
    const topicById = new Map(parseAllRules().map((rule) => [rule.id, rule.topic]));

    expect(topicById.get("GRM-02")).toBe("copy");
    expect(topicById.get("FRM-01")).toBe("forms");
    expect(topicById.get("TAB-12")).toBe("tables");
    expect(topicById.get("ERR-04")).toBe("errors");
    expect(topicById.get("EMP-04")).toBe("empty states");
    expect(topicById.get("ONB-01")).toBe("onboarding");
    expect(topicById.get("LAY-06")).toBe("layout");
    expect(topicById.get("ACT-09")).toBe("copy");
  });

  it("give every design rule from the Emil Kowalski set a DES ID, and only those", () => {
    const rules = parseAllRules();
    const designIds = rules.filter((rule) => rule.id.startsWith("DES-")).map((rule) => rule.id);

    expect(designIds).toHaveLength(36);
    expect(rules.filter((rule) => rule.id.startsWith("DES-")).every((rule) => rule.topic === "design")).toBe(true);
  });

  it("make the design check's rules lint rules", () => {
    const checkTypeById = new Map(parseAllRules().map((rule) => [rule.id, rule.check]));
    const designCheckRuleIds = ["DES-03", "DES-04", "DES-05", "DES-09", "DES-17", "DES-27", "DES-28", "DES-35"];

    expect(designCheckRuleIds.filter((id) => checkTypeById.get(id) !== "lint")).toEqual([]);
  });

  it("carry a reason and at least one source on every rule", () => {
    for (const rule of parseAllRules()) {
      expect(rule.reason.length, rule.id).toBeGreaterThan(10);
      expect(rule.sources.length, rule.id).toBeGreaterThan(0);
    }
  });
});

describe("the checklists", () => {
  it("hold the 12 copy questions word for word", () => {
    expect(parseChecklists(readBuiltChecklistsMarkdown()).copy).toEqual(COPY_QUESTIONS);
  });

  it("hold the 10 design questions word for word", () => {
    expect(parseChecklists(readBuiltChecklistsMarkdown()).design).toEqual(DESIGN_QUESTIONS);
  });

  it("can be written back to the same markdown they were read from", () => {
    const markdown = readBuiltChecklistsMarkdown();

    expect(renderChecklistsMarkdown(parseChecklists(markdown))).toBe(markdown);
  });
});

describe("the banned word list", () => {
  it("starts with every term the copy rules decision names", () => {
    const terms = parseBannedWords(readBuiltBannedWordsJson()).map((word) => word.term);

    expect(terms).toEqual(BANNED_TERMS);
  });
});
