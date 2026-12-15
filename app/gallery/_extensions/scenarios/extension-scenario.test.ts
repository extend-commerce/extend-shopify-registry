import { describe, expect, it } from "vitest";

import { createStandInSettings } from "@/app/gallery/_extensions/scenarios/sample-stand-in-settings";
import { findExtensionState, resolveExtensionRun, type ExtensionScenario } from "./extension-scenario";

const SCENARIO: ExtensionScenario = {
  name: "checkout-test",
  targets: [{ target: "purchase.checkout.block.render", module: "Block" }],
  base: createStandInSettings({ capabilities: ["api_access"], changes: {} }),
  graphql: { Offers: { data: { products: [] } } },
  appServer: { "POST https://app.example.com/survey": { body: { saved: true } } },
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "slow-note", label: "Slow note", overrides: { standIn: { changes: { note: { delayMs: 11_000 } } } } },
    { key: "offline", label: "Offline", overrides: { fetch: { isOffline: true }, graphql: { Offers: { errors: [{ message: "Throttled" }] } }, appServer: { "POST https://app.example.com/survey": { status: 500 } } } },
  ],
};

describe("findExtensionState", () => {
  it("finds a state by key and falls back to the first", () => {
    expect(findExtensionState(SCENARIO, "offline").label).toBe("Offline");
    expect(findExtensionState(SCENARIO, "missing").key).toBe("ready");
    expect(findExtensionState(SCENARIO, undefined).key).toBe("ready");
  });

  it("throws for a scenario with no states", () => {
    expect(() => findExtensionState({ ...SCENARIO, states: [] }, undefined)).toThrow("has no states");
  });
});

describe("resolveExtensionRun", () => {
  it("runs the base settings when the state changes nothing", () => {
    const run = resolveExtensionRun(SCENARIO, "ready");
    expect(run.standIn).toEqual(SCENARIO.base);
    expect(run.fetch.capabilities).toEqual(["api_access"]);
    expect(run.fetch.isOffline).toBeUndefined();
  });

  it("replaces a stand-in member whole and leaves the rest", () => {
    const run = resolveExtensionRun(SCENARIO, "slow-note");
    expect(run.standIn.changes).toEqual({ note: { delayMs: 11_000 } });
    expect(run.standIn.lines).toBe(SCENARIO.base.lines);
  });

  it("lays a state's answers over the scenario's, by operation name and by route", () => {
    const run = resolveExtensionRun(SCENARIO, "offline");
    expect(run.fetch.isOffline).toBe(true);
    expect(run.fetch.graphql.Offers).toEqual({ errors: [{ message: "Throttled" }] });
    expect(run.fetch.appServer["POST https://app.example.com/survey"]).toEqual({ status: 500 });
  });

  it("does not change the scenario", () => {
    const before = JSON.stringify(SCENARIO);
    resolveExtensionRun(SCENARIO, "offline");
    expect(JSON.stringify(SCENARIO)).toBe(before);
  });
});
