import { describe, expect, it } from "vitest";

import { canStepNumber, stepNumberText } from "./number-steps";

describe("stepping a number", () => {
  it("adds and subtracts the step", () => {
    expect(stepNumberText("3", 1, { step: 1 })).toBe("4");
    expect(stepNumberText("3", -1, { step: 2 })).toBe("1");
  });

  it("starts from zero when the field is empty or not a number", () => {
    expect(stepNumberText("", 1, { step: 1 })).toBe("1");
    expect(stepNumberText("abc", -1, { step: 5 })).toBe("-5");
  });

  it("lands on the limit instead of passing it", () => {
    expect(stepNumberText("9", 1, { step: 5, max: 10 })).toBe("10");
    expect(stepNumberText("2", -1, { step: 5, min: 1 })).toBe("1");
  });

  it("keeps decimals clean", () => {
    expect(stepNumberText("0.1", 1, { step: 0.2 })).toBe("0.3");
    expect(stepNumberText("9.99", 1, { step: 1 })).toBe("10.99");
  });

  it("knows when a stepper has nothing left to do", () => {
    expect(canStepNumber("10", 1, { step: 1, max: 10 })).toBe(false);
    expect(canStepNumber("10", -1, { step: 1, max: 10 })).toBe(true);
    expect(canStepNumber("1", -1, { step: 1, min: 1 })).toBe(false);
    expect(canStepNumber("1", 1, { step: 1 })).toBe(true);
  });
});
