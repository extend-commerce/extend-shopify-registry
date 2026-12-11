import { describe, expect, it } from "vitest";

import { POS_FIXTURE_SCENARIO } from "@/tests/fixtures/pos-extension/scenario";

import { findScenarioState, resolveScenarioRun } from "./pos-scenario";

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

describe("findScenarioState", () => {
  it("falls back to the first state for a key it does not know", () => {
    expect(findScenarioState(POS_FIXTURE_SCENARIO, "nope").key).toBe("ready");
  });
});
