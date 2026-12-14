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

describe("findScenarioState", () => {
  it("falls back to the first state for a key it does not know", () => {
    expect(findScenarioState(POS_FIXTURE_SCENARIO, "nope").key).toBe("ready");
  });
});

describe("resolveScenarioRun for a state that answers one GraphQL operation differently", () => {
  const scenario: PosScenario = {
    ...POS_FIXTURE_SCENARIO,
    graphql: { ...POS_FIXTURE_SCENARIO.graphql, SavePoints: { data: { saved: true } } },
    states: [
      { key: "ready", label: "Ready", overrides: {} },
      { key: "save-fails", label: "Save fails", overrides: { graphql: { SavePoints: { errors: [{ message: "Denied" }] } } } },
    ],
  };

  it("replaces that operation's answer and keeps the rest", () => {
    const { graphql } = resolveScenarioRun(scenario, "save-fails", "ipad").fetch;

    expect(graphql.SavePoints).toEqual({ errors: [{ message: "Denied" }] });
    expect(graphql.LoyaltyPoints).toEqual(POS_FIXTURE_SCENARIO.graphql.LoyaltyPoints);
  });

  it("leaves the scenario's answers alone in a state that overrides nothing", () => {
    expect(resolveScenarioRun(scenario, "ready", "ipad").fetch.graphql.SavePoints).toEqual({ data: { saved: true } });
  });
});
