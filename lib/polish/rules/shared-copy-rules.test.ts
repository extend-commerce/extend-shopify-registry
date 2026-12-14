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

const ADMIN_ONLY_COPY_RULE_IDS = ["VOI-01", "CON-08", "WRD-08", ...range("WRD", 12, 20)];

const BUYER_ADMIN_COPY_RULE_IDS = ["CON-09", "CON-10", "GRM-28"];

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

  it("all list admin and pos, and the buyer-facing ones also list checkout or customer account", () => {
    const buyerSurfaces = new Set(
      "VOI-02 VOI-04 VOI-05 VOI-07 VOI-09 VOI-10 VOI-11 VOI-12 VOI-13 CON-01 CON-02 CON-03 CON-04 CON-05 CON-07 GRM-01 GRM-02 GRM-03 GRM-04 GRM-05 GRM-06 GRM-07 GRM-08 GRM-10 GRM-11 GRM-12 GRM-13 GRM-14 GRM-15 GRM-16 GRM-17 GRM-23 GRM-24 GRM-25 GRM-26 WRD-01 WRD-02 WRD-03 WRD-04 WRD-05 WRD-06 ACT-09 ACT-14 TAB-15 FRM-14 FRM-16 ERR-15 ERR-16 TRU-03".split(" "),
    );
    const wrong = SHARED_RULE_IDS.filter((id) => {
      const surfaces = rulesById.get(id)?.surfaces.join();
      if (id === "WRD-07") return surfaces !== "admin,pos,customer-account";
      if (buyerSurfaces.has(id)) return surfaces !== "admin,pos,checkout,customer-account";
      return surfaces !== "admin,pos";
    });

    expect(wrong).toEqual([]);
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

  it("adds checkout and customer account to the admin copy rules that fit buyers, and not POS", () => {
    const wrong = BUYER_ADMIN_COPY_RULE_IDS.filter(
      (id) => rulesById.get(id)?.surfaces.join() !== "admin,checkout,customer-account",
    );

    expect(wrong).toEqual([]);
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
