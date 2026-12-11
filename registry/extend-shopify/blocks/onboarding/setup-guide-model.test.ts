import { describe, expect, it } from "vitest";

import {
  assertStepLimit,
  canResumeGuide,
  limitSteps,
  summarizeProgress,
  type SetupStep,
} from "./setup-guide-model";

function makeSteps(count: number): SetupStep[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `step-${index + 1}`,
    heading: `Step ${index + 1}`,
    description: "Does one thing",
    actionLabel: "Open",
    actionHref: "/app/step",
  }));
}

describe("assertStepLimit", () => {
  it("accepts one to five steps", () => {
    expect(() => assertStepLimit(makeSteps(1))).not.toThrow();
    expect(() => assertStepLimit(makeSteps(5))).not.toThrow();
  });

  it("refuses six steps and names the Built for Shopify requirement", () => {
    expect(() => assertStepLimit(makeSteps(6))).toThrow(/at most 5 steps.*4\.2\.2.*got 6/i);
  });

  it("refuses a guide with no steps", () => {
    expect(() => assertStepLimit([])).toThrow(/at least one step/i);
  });

  it("refuses two steps that share an id", () => {
    const steps = [...makeSteps(2), { ...makeSteps(1)[0] }];

    expect(() => assertStepLimit(steps)).toThrow(/step-1/);
  });
});

describe("limitSteps", () => {
  it("keeps the first five of six steps", () => {
    expect(limitSteps(makeSteps(6)).map((step) => step.id)).toEqual(["step-1", "step-2", "step-3", "step-4", "step-5"]);
  });

  it("keeps a guide of five or fewer as it is", () => {
    expect(limitSteps(makeSteps(3))).toHaveLength(3);
  });
});

describe("summarizeProgress", () => {
  it("counts no steps as done in a fresh guide and points at the first step", () => {
    const progress = summarizeProgress(makeSteps(4), []);

    expect(progress).toEqual({
      completedCount: 0,
      totalCount: 4,
      isComplete: false,
      firstIncompleteStepId: "step-1",
      label: "0 of 4 steps completed",
    });
  });

  it("points at the first step that is not done, even when a later one is", () => {
    const progress = summarizeProgress(makeSteps(4), ["step-1", "step-3"]);

    expect(progress.completedCount).toBe(2);
    expect(progress.firstIncompleteStepId).toBe("step-2");
    expect(progress.label).toBe("2 of 4 steps completed");
  });

  it("is complete when every step is done, and points at nothing", () => {
    const progress = summarizeProgress(makeSteps(3), ["step-1", "step-2", "step-3"]);

    expect(progress).toMatchObject({ isComplete: true, firstIncompleteStepId: null, completedCount: 3 });
  });

  it("ignores ids that are not steps in the guide, and ids listed twice", () => {
    const progress = summarizeProgress(makeSteps(2), ["step-1", "step-1", "old-step"]);

    expect(progress.completedCount).toBe(1);
    expect(progress.isComplete).toBe(false);
  });

  it("says step, not steps, for a guide of one", () => {
    expect(summarizeProgress(makeSteps(1), []).label).toBe("0 of 1 step completed");
  });
});

describe("canResumeGuide", () => {
  const unfinished = summarizeProgress(makeSteps(3), ["step-1"]);
  const finished = summarizeProgress(makeSteps(3), ["step-1", "step-2", "step-3"]);

  it("lets a merchant bring back a dismissed guide that is not finished", () => {
    expect(canResumeGuide("dismissed", unfinished)).toBe(true);
  });

  it("does not offer it while the guide shows, or after it was removed", () => {
    expect(canResumeGuide("active", unfinished)).toBe(false);
    expect(canResumeGuide("removed", unfinished)).toBe(false);
  });

  it("does not offer it when every step is done, because there is nothing left to finish", () => {
    expect(canResumeGuide("dismissed", finished)).toBe(false);
  });
});
