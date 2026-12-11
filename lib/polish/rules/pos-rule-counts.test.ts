import { describe, expect, it } from "vitest";

import { readBuiltRulesMarkdown } from "../built-registry";
import { parseRulesMarkdown } from "./parse-rules";
import { RULE_TOPICS, type Rule, type RuleTopic } from "./schema";

// The spec's table of POS rules per file. Counts only the rules with a POS ID: the shared admin copy rules
// in the same files are not POS rules.
// TODO(#37): add "pos components" 55 and "forms" 15 when the ticket that writes them merges.
const POS_RULES_PER_TOPIC: readonly { topic: RuleTopic; count: number }[] = [
  { topic: "pos targets", count: 43 },
  { topic: "pos device", count: 25 },
  { topic: "errors", count: 19 },
  { topic: "empty states", count: 4 },
  { topic: "copy", count: 8 },
];

function readPosRules(topic: RuleTopic): Rule[] {
  return parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules.filter((rule) => rule.id.startsWith("POS-"));
}

describe("the POS rule files", () => {
  it.each(POS_RULES_PER_TOPIC)("hold $count POS rules in $topic", ({ topic, count }) => {
    expect(readPosRules(topic)).toHaveLength(count);
  });

  it("mark every POS rule as POS only", () => {
    for (const rule of RULE_TOPICS.flatMap(readPosRules)) expect(rule.surfaces, rule.id).toEqual(["pos"]);
  });

  it("never repeat a POS rule ID, in a file or across files", () => {
    const ids = RULE_TOPICS.flatMap(readPosRules).map((rule) => rule.id);

    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it("number the POS-FDB rules 1 to 23, split between errors and empty states", () => {
    const errorIds = readPosRules("errors").map((rule) => rule.id);
    const emptyStateIds = readPosRules("empty states").map((rule) => rule.id);
    const numbers = [...errorIds, ...emptyStateIds].map((id) => Number.parseInt(id.slice("POS-FDB-".length), 10)).sort((a, b) => a - b);

    expect(numbers).toEqual(Array.from({ length: 23 }, (_, index) => index + 1));
    expect(emptyStateIds).toEqual(["POS-FDB-16", "POS-FDB-17", "POS-FDB-18", "POS-FDB-22"]);
  });

  it("give POS-TCH its six rules, with no POS-TCH-06", () => {
    expect(readPosRules("pos device").filter((rule) => rule.id.startsWith("POS-TCH-")).map((rule) => rule.id)).toEqual([
      "POS-TCH-01",
      "POS-TCH-02",
      "POS-TCH-03",
      "POS-TCH-04",
      "POS-TCH-05",
      "POS-TCH-07",
    ]);
  });
});
