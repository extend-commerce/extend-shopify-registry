import { describe, expect, it } from "vitest";

import { readBuiltCodeFiles, readBuiltRegistryDependencies, readBuiltRulesMarkdown } from "../built-registry";
import { findPosTarget } from "../check-pos/pos-targets";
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

describe("the registered POS templates", () => {
  const posTemplates = REGISTERED_TEMPLATES.filter((entry) => entry.surface === "pos");

  it("are named with the pos- prefix, and no admin template is", () => {
    expect(REGISTERED_TEMPLATES.filter((entry) => entry.surface === "admin" && entry.name.startsWith("pos-"))).toEqual([]);
    expect(posTemplates.filter((entry) => !entry.name.startsWith("pos-"))).toEqual([]);
  });

  it("carry extension details exactly when the surface is an extension, and a minimum POS version only on POS", () => {
    const mismatched = REGISTERED_TEMPLATES.filter((entry) => ("extension" in entry) !== (entry.surface !== "admin"));
    const posMissingVersion = posTemplates.filter((entry) => entry.extension.minimumPosVersion === "");

    expect(mismatched).toEqual([]);
    expect(posMissingVersion).toEqual([]);
  });

  it.each(posTemplates.map((entry) => [entry.name, entry] as const))("%s names targets that Polish knows, and files its registry item holds", (_name, entry) => {
    const details = entry.extension;
    const builtTargets = readBuiltCodeFiles(entry.codeSource).map((file) => file.target);

    expect(details.targets.filter(({ target }) => findPosTarget(target) === null)).toEqual([]);
    expect([...details.targets.map(({ file }) => file), details.localeFile].filter((file) => !builtTargets.includes(file))).toEqual([]);
  });
});
