import { describe, expect, it } from "vitest";

import { KNOWN_POS_ICONS } from "@/app/gallery/_pos/known-package-surface";

import { readBuiltRulesMarkdown } from "../built-registry";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { type RuleTopic } from "../rules/schema";
import { EMPTY_STATE_ICON_TYPES } from "./check-empty-state-graphic";
import { checkPosDesign } from "./check-pos-design";
import { POS_CHECKS } from "./pos-checks";

type Place = { ruleId: string; line: number; column: number };

function flagsFor(code: string, ruleId: string): Place[] {
  return checkPosDesign({ code }).flags
    .filter((flag) => flag.ruleId === ruleId)
    .map(({ line, column }) => ({ ruleId, line, column }));
}

function readRules(topic: RuleTopic) {
  return parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules;
}

describe("the POS device and feedback rules", () => {
  const posRules = [...readRules("pos device"), ...readRules("errors"), ...readRules("empty states")].filter((rule) =>
    rule.id.startsWith("POS-"),
  );

  it("have a check for every lint rule, so a new lint rule cannot go unchecked", () => {
    const checkedRuleIds = new Set(POS_CHECKS.map((check) => check.ruleId));
    const uncheckedRuleIds = posRules.filter((rule) => rule.check === "lint" && !checkedRuleIds.has(rule.id)).map((rule) => rule.id);

    expect(uncheckedRuleIds).toEqual([]);
  });

  it("are lint for exactly the three rules that have a check", () => {
    expect(posRules.filter((rule) => rule.check === "lint").map((rule) => rule.id)).toEqual(["POS-TCH-07", "POS-FDB-12", "POS-FDB-17"]);
  });

  it("write the offline rules the spec leaves as review as review", () => {
    for (const ruleId of ["POS-OFF-02", "POS-OFF-07"]) {
      expect(posRules.find((rule) => rule.id === ruleId)?.check, ruleId).toBe("review");
    }
  });

  it("write the touch and performance numbers as measure rules, with no script", () => {
    const measureIds = posRules.filter((rule) => rule.check === "measure").map((rule) => rule.id);

    expect(measureIds).toEqual(["POS-TCH-01", "POS-TCH-02", "POS-PRF-01", "POS-PRF-05"]);
  });
});

describe("POS-TCH-07: percentage size in a scrollable container", () => {
  it("flags an s-stack with a percentage inline size inside an s-scroll-box, at its line and column", () => {
    const code = '<s-scroll-box>\n  <s-stack inlineSize="50%">\n    <s-text />\n  </s-stack>\n</s-scroll-box>';

    expect(flagsFor(code, "POS-TCH-07")).toEqual([{ ruleId: "POS-TCH-07", line: 2, column: 3 }]);
  });

  it("flags every size attribute, in camel case and kebab case", () => {
    const attributes = ["blockSize", "maxBlockSize", "maxInlineSize", "minBlockSize", "minInlineSize", "inline-size", "min-block-size"];

    for (const attribute of attributes) {
      expect(flagsFor(`<s-scroll-box><s-stack ${attribute}="100%" /></s-scroll-box>`, "POS-TCH-07"), attribute).toHaveLength(1);
    }
  });

  it("flags a stack deeper inside the scroll box, and one written in an expression", () => {
    const code = '<s-scroll-box><s-section>{items.map(() => <s-stack inlineSize={"40%"} />)}</s-section></s-scroll-box>';

    expect(flagsFor(code, "POS-TCH-07")).toHaveLength(1);
  });

  it("passes a pixel size in a scroll box", () => {
    expect(flagsFor('<s-scroll-box><s-stack inlineSize="320px" /></s-scroll-box>', "POS-TCH-07")).toEqual([]);
  });

  it("passes a percentage size outside a scroll box", () => {
    expect(flagsFor('<s-page><s-stack inlineSize="50%" /></s-page>', "POS-TCH-07")).toEqual([]);
  });

  it("passes an s-stack with no size in a scroll box", () => {
    expect(flagsFor('<s-scroll-box><s-stack gap="base" /></s-scroll-box>', "POS-TCH-07")).toEqual([]);
  });

  it("passes a size kept in a variable, which the scanner does not follow", () => {
    expect(flagsFor("<s-scroll-box><s-stack inlineSize={width} /></s-scroll-box>", "POS-TCH-07")).toEqual([]);
  });
});

describe("POS-FDB-12: badge text is plain text", () => {
  it("flags an s-badge that holds a tag, at the tag it holds", () => {
    const code = '<s-stack>\n  <s-badge tone="info"><s-icon type="info" /> New</s-badge>\n</s-stack>';

    expect(flagsFor(code, "POS-FDB-12")).toEqual([{ ruleId: "POS-FDB-12", line: 2, column: 24 }]);
  });

  it("passes an s-badge with text and a translate call", () => {
    expect(flagsFor('<s-badge tone="success">Paid</s-badge>', "POS-FDB-12")).toEqual([]);
    expect(flagsFor('<s-badge>{shopify.i18n.translate("paid")}</s-badge>', "POS-FDB-12")).toEqual([]);
  });

  it("passes a badge written next to an icon", () => {
    expect(flagsFor('<s-stack><s-icon type="info" /><s-badge>New</s-badge></s-stack>', "POS-FDB-12")).toEqual([]);
  });
});

describe("POS-FDB-17: empty state graphic", () => {
  it("allows only icon types the package has", () => {
    expect(EMPTY_STATE_ICON_TYPES.filter((iconType) => !KNOWN_POS_ICONS.includes(iconType))).toEqual([]);
  });

  it("flags circle-info, which Shopify's page names but the package has no icon for", () => {
    expect(flagsFor('<s-empty-state><s-icon slot="graphic" type="circle-info" /></s-empty-state>', "POS-FDB-17")).toHaveLength(1);
  });

  it.each(EMPTY_STATE_ICON_TYPES)("passes an s-icon of type %s", (iconType) => {
    expect(flagsFor(`<s-empty-state heading="a"><s-icon slot="graphic" type="${iconType}" /></s-empty-state>`, "POS-FDB-17")).toEqual([]);
  });

  it("flags an icon type that is not one of the three, at the graphic", () => {
    const code = '<s-empty-state heading="a">\n  <s-icon slot="graphic" type="cart" />\n</s-empty-state>';

    expect(flagsFor(code, "POS-FDB-17")).toEqual([{ ruleId: "POS-FDB-17", line: 2, column: 3 }]);
  });

  it("flags a graphic that is not an s-icon, and an icon with no type", () => {
    expect(flagsFor('<s-empty-state><s-image slot="graphic" src="a.png" /></s-empty-state>', "POS-FDB-17")).toHaveLength(1);
    expect(flagsFor('<s-empty-state><s-icon slot="graphic" /></s-empty-state>', "POS-FDB-17")).toHaveLength(1);
  });

  it("passes an empty state with no graphic, and an icon type kept in a variable", () => {
    expect(flagsFor('<s-empty-state heading="a" />', "POS-FDB-17")).toEqual([]);
    expect(flagsFor('<s-empty-state><s-icon slot="graphic" type={iconType} /></s-empty-state>', "POS-FDB-17")).toEqual([]);
  });

  it("passes an icon with a spread of props, which the scanner does not follow", () => {
    expect(flagsFor('<s-empty-state><s-icon slot="graphic" {...props} /></s-empty-state>', "POS-FDB-17")).toEqual([]);
  });

  it("ignores an icon that is not the graphic", () => {
    expect(flagsFor('<s-empty-state><s-icon type="cart" /></s-empty-state>', "POS-FDB-17")).toEqual([]);
  });
});
