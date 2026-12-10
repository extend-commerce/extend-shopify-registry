import { describe, expect, it } from "vitest";

import { assertStepLimit } from "@/registry/extend-shopify/blocks/onboarding/setup-guide-model";

import { getOnboardingScene, SETUP_STEPS } from "./onboarding-sample-data";

describe("getOnboardingScene", () => {
  it("opens fresh: an active guide with no step done", () => {
    expect(getOnboardingScene("fresh")).toMatchObject({ status: "active", completedStepIds: [], isLoading: false });
  });

  it("has two of four steps done in progress", () => {
    const scene = getOnboardingScene("in-progress");

    expect(scene.steps).toHaveLength(4);
    expect(scene.completedStepIds).toHaveLength(2);
  });

  it("has every step done in all done, with the guide still showing so it can be removed", () => {
    const scene = getOnboardingScene("all-done");

    expect(scene.completedStepIds).toHaveLength(scene.steps.length);
    expect(scene.status).toBe("active");
  });

  it("hides the guide when dismissed, with a step still to finish", () => {
    const scene = getOnboardingScene("dismissed");

    expect(scene.status).toBe("dismissed");
    expect(scene.completedStepIds.length).toBeLessThan(scene.steps.length);
  });

  it("is loading in the loading state", () => {
    expect(getOnboardingScene("loading").isLoading).toBe(true);
  });

  it("uses all five steps, with long words, in the worst case, and still keeps the limit", () => {
    const scene = getOnboardingScene("worst-case");

    expect(scene.steps).toHaveLength(5);
    expect(() => assertStepLimit(scene.steps)).not.toThrow();
    expect(scene.steps[0].heading.length).toBeGreaterThan(60);
  });

  it("keeps the sample steps within the limit", () => {
    expect(() => assertStepLimit(SETUP_STEPS)).not.toThrow();
  });
});
