import { describe, expect, it } from "vitest";

import { POS_FIXTURE_SCENARIO } from "@/tests/fixtures/pos-extension/scenario";

import { findScenarioState, resolveScenarioRun, type PosScenario } from "./pos-scenario";

describe("resolveScenarioRun", () => {
  it("uses the base settings and the device for the first state", () => {
    const run = resolveScenarioRun(POS_FIXTURE_SCENARIO, undefined, "iphone");
    expect(run.standIn.device).toBe("iphone");
    expect(run.standIn.connectivity).toBe("Connected");
    expect(run.standIn.cart.lineItems).toHaveLength(2);
    expect(run.fetch.isOffline).toBe(false);
  });

  it("replaces the cart for a state that sets one", () => {
    expect(resolveScenarioRun(POS_FIXTURE_SCENARIO, "empty-cart", "ipad").standIn.cart.lineItems).toEqual([]);
  });

  it("turns the fetch stand-in offline for a disconnected state", () => {
    const run = resolveScenarioRun(POS_FIXTURE_SCENARIO, "offline", "ipad");
    expect(run.standIn.connectivity).toBe("Disconnected");
    expect(run.fetch.isOffline).toBe(true);
  });

  it("passes a delay and a forced failure to the fetch stand-in", () => {
    expect(resolveScenarioRun(POS_FIXTURE_SCENARIO, "slow", "ipad").fetch.delayMs).toBe(1500);
    expect(resolveScenarioRun(POS_FIXTURE_SCENARIO, "failed", "ipad").fetch.failureMessage).toBe("The points service is down");
  });
});

describe("resolveScenarioRun for the cart and translation overrides", () => {
  const scenario: PosScenario = {
    ...POS_FIXTURE_SCENARIO,
    states: [
      { key: "ready", label: "Ready", overrides: {} },
      { key: "slow-cart", label: "Slow cart", overrides: { cartCalls: { delayMs: 500 } } },
      { key: "long", label: "Long", overrides: { translations: { tileHeading: "A very long heading" } } },
    ],
  };

  it("passes the cart call settings of a state to the stand-ins, and none for a state without them", () => {
    expect(resolveScenarioRun(scenario, "slow-cart", "ipad").standIn.cartCalls).toEqual({ delayMs: 500 });
    expect(resolveScenarioRun(scenario, "ready", "ipad").standIn.cartCalls).toBeUndefined();
  });

  it("replaces the locale strings for a state that sets them", () => {
    expect(resolveScenarioRun(scenario, "long", "ipad").standIn.translations).toEqual({ tileHeading: "A very long heading" });
    expect(resolveScenarioRun(scenario, "ready", "ipad").standIn.translations).toBe(scenario.base.translations);
  });
});

describe("resolveScenarioRun for the Direct API answers of a state", () => {
  const scenario: PosScenario = {
    ...POS_FIXTURE_SCENARIO,
    graphql: { LoyaltyPoints: { data: { customer: { tier: "Silver" } } }, OtherQuery: { data: {} } },
    states: [
      { key: "ready", label: "Ready", overrides: {} },
      { key: "gold", label: "Gold", overrides: { graphql: { LoyaltyPoints: { data: { customer: { tier: "Gold" } } } } } },
    ],
  };

  it("replaces the answer of the operation a state names and keeps the others", () => {
    const { graphql } = resolveScenarioRun(scenario, "gold", "ipad").fetch;

    expect(graphql.LoyaltyPoints).toEqual({ data: { customer: { tier: "Gold" } } });
    expect(graphql.OtherQuery).toEqual({ data: {} });
  });

  it("keeps the scenario's own answers for a state with none", () => {
    expect(resolveScenarioRun(scenario, "ready", "ipad").fetch.graphql).toEqual(scenario.graphql);
  });
});

describe("findScenarioState", () => {
  it("falls back to the first state for a key it does not know", () => {
    expect(findScenarioState(POS_FIXTURE_SCENARIO, "nope").key).toBe("ready");
  });
});
