import { describe, expect, it } from "vitest";

import { readPosDetails } from "@/lib/polish/templates/catalogue";
import { POS_DETAIL_BLOCK_TEMPLATE } from "@/lib/polish/templates/pos-detail-block-template";

import { POS_DETAIL_BLOCK_SCENARIO } from "./pos-detail-block-scenario";
import { resolveScenarioRun } from "./pos-scenario";

describe("the pos-detail-block scenario", () => {
  it("runs the catalogue's own target, from the file its registry item ships", () => {
    const { targets } = readPosDetails(POS_DETAIL_BLOCK_TEMPLATE);

    expect(POS_DETAIL_BLOCK_SCENARIO.targets).toEqual(targets.map(({ target }) => ({ target, module: "Block" })));
  });

  it("has a state for data, loading, empty, error and the worst case, and for the two ways the action can be off", () => {
    expect(POS_DETAIL_BLOCK_SCENARIO.states.map((state) => state.key)).toEqual([
      "data",
      "below-minimum",
      "loading",
      "empty",
      "error",
      "redeem-refused",
      "worst-case",
    ]);
  });

  it("gives the customer screen a customer id, which is all POS gives a block", () => {
    expect(POS_DETAIL_BLOCK_SCENARIO.base.context.customer).toEqual({ id: expect.any(Number) });
  });

  it("answers the two operations the block sends, by name", () => {
    expect(Object.keys(POS_DETAIL_BLOCK_SCENARIO.graphql).sort()).toEqual(["LoyaltyBalance", "RedeemLoyaltyPoints"]);
  });

  it("makes the loading state wait longer than the block's timeout, so the block shows its loading line", () => {
    const { fetch } = resolveScenarioRun(POS_DETAIL_BLOCK_SCENARIO, "loading", "ipad");

    expect(fetch.delayMs).toBeGreaterThan(10_000);
  });

  it("gives the worst case a long name, a long tier and the longest wording", () => {
    const { fetch, standIn } = resolveScenarioRun(POS_DETAIL_BLOCK_SCENARIO, "worst-case", "iphone");

    expect(JSON.stringify(fetch.graphql.LoyaltyBalance)).toContain("Featherstonehaugh");
    expect(String(standIn.translations.block_heading).length).toBeGreaterThan(30);
  });
});
