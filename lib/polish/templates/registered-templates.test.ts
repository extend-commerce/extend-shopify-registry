import { describe, expect, it } from "vitest";

import { readBuiltRegistryDependencies, readBuiltRulesMarkdown } from "../built-registry";
import { doesRuleApplyToSurface } from "../rules/rule-surfaces";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { RULE_TOPICS } from "../rules/schema";
import { REGISTERED_TEMPLATES } from "./registered-templates";

const KNOWN_RULE_IDS = new Set(
  RULE_TOPICS.flatMap((topic) => parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules.map((rule) => rule.id)),
);

describe.each(REGISTERED_TEMPLATES.map((entry) => [entry.name, entry] as const))("template %s", (_name, entry) => {
  it("follows only rules that exist", () => {
    const unknownIds = entry.ruleIds.filter((ruleId) => !KNOWN_RULE_IDS.has(ruleId));

    expect(unknownIds).toEqual([]);
  });

  it("keeps exceptions only for rules that exist, and not for rules it claims to follow", () => {
    const exceptionIds = entry.keptExceptions.map((exception) => exception.ruleId);

    expect(exceptionIds.filter((ruleId) => !KNOWN_RULE_IDS.has(ruleId))).toEqual([]);
    expect(exceptionIds.filter((ruleId) => entry.ruleIds.includes(ruleId))).toEqual([]);
  });

  it("gives every kept exception a reason", () => {
    expect(entry.keptExceptions.every((exception) => exception.reason.trim() !== "")).toBe(true);
  });

  it("follows only rules that apply to its own surface", () => {
    const wrongSurface = [...entry.ruleIds, ...entry.keptExceptions.map((exception) => exception.ruleId)].filter(
      (ruleId) => !doesRuleApplyToSurface(ruleId, entry.surface),
    );

    expect(wrongSurface).toEqual([]);
  });

  it("declares the same registry dependencies as its built registry item", () => {
    expect(entry.registryDependencies).toEqual(readBuiltRegistryDependencies(entry.codeSource));
  });

  it("has a gallery page at /gallery/<name>", () => {
    expect(entry.galleryPath).toBe(`/gallery/${entry.name}`);
  });
});

describe("the registered templates", () => {
  it("have unique names", () => {
    const names = REGISTERED_TEMPLATES.map((entry) => entry.name);

    expect(new Set(names).size).toBe(names.length);
  });
});
