import { describe, expect, it } from "vitest";

import { readBuiltRulesMarkdown } from "../built-registry";
import { parseRulesMarkdown } from "./parse-rules";
import { RULE_TOPICS, type Rule } from "./schema";

function range(prefix: string, from: number, to: number): string[] {
  return Array.from({ length: to - from + 1 }, (_, index) => `${prefix}-${String(from + index).padStart(2, "0")}`);
}

// The 70 admin copy rules the POS spec shares with POS.
const SHARED_RULE_IDS = [
  ...range("VOI", 2, 13),
  ...range("CON", 1, 7),
  ...range("GRM", 1, 27),
  ...range("WRD", 1, 7),
  ...range("WRD", 9, 11),
  ...range("WRD", 21, 25),
  "ACT-09",
  "ACT-14",
  "TAB-15",
  "FRM-14",
  "FRM-16",
  "ERR-15",
  "ERR-16",
  "TRU-03",
  "TRU-04",
];

const ADMIN_ONLY_COPY_RULE_IDS = ["VOI-01", "CON-08", "CON-09", "CON-10", "GRM-28", "WRD-08", ...range("WRD", 12, 20)];

const POS_COPY_RULE_IDS = ["01", "02", "04", "05", "06", "07", "08", "11"].map((number) => `POS-CPY-${number}`);

const rulesById = new Map<string, Rule>(
  RULE_TOPICS.flatMap((topic) =>
    parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules.map((rule): [string, Rule] => [rule.id, rule]),
  ),
);

describe("the rules shared between admin and POS", () => {
  it("number 70", () => {
    expect(new Set(SHARED_RULE_IDS).size).toBe(70);
  });

  it("all exist in the built rule files", () => {
    expect(SHARED_RULE_IDS.filter((id) => !rulesById.has(id))).toEqual([]);
  });

  it("all list admin and pos as their surfaces", () => {
    const notShared = SHARED_RULE_IDS.filter((id) => rulesById.get(id)?.surfaces.join() !== "admin,pos");

    expect(notShared).toEqual([]);
  });

  it("are the only admin rules that list pos", () => {
    const sharedIds = new Set(SHARED_RULE_IDS);
    const unexpected = [...rulesById.values()]
      .filter((rule) => rule.surfaces.includes("pos") && !rule.id.startsWith("POS-") && !sharedIds.has(rule.id))
      .map((rule) => rule.id);

    expect(unexpected).toEqual([]);
  });

  it("leave the admin only copy rules admin only", () => {
    const missing = ADMIN_ONLY_COPY_RULE_IDS.filter((id) => !rulesById.has(id));
    const listingPos = ADMIN_ONLY_COPY_RULE_IDS.filter((id) => rulesById.get(id)?.surfaces.includes("pos"));

    expect(missing).toEqual([]);
    expect(listingPos).toEqual([]);
  });
});

describe("the POS copy rules", () => {
  it("are the eight the spec lists, for POS only, in the copy topic", () => {
    const posCopyRules = [...rulesById.values()].filter((rule) => rule.id.startsWith("POS-CPY-"));

    expect(posCopyRules.map((rule) => rule.id)).toEqual(POS_COPY_RULE_IDS);
    for (const rule of posCopyRules) {
      expect(rule.surfaces).toEqual(["pos"]);
      expect(rule.topic).toBe("copy");
    }
  });

  it("write POS-CPY-05 as lint and POS-CPY-07 as review", () => {
    expect(rulesById.get("POS-CPY-05")?.check).toBe("lint");
    expect(rulesById.get("POS-CPY-07")?.check).toBe("review");
  });
});
