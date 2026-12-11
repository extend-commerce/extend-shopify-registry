import { describe, expect, it } from "vitest";

import { isEaseInCurve, parseCubicBezier } from "./easing";

describe("isEaseInCurve", () => {
  it.each([
    ["CSS ease-in", [0.42, 0, 1, 1]],
    ["Material accelerate", [0.4, 0, 1, 1]],
    ["ease-in-sine", [0.12, 0, 0.39, 0]],
    ["ease-in-cubic", [0.32, 0, 0.67, 0]],
  ])("flags %s", (_name, [x1, y1, x2, y2]) => {
    expect(isEaseInCurve({ x1, y1, x2, y2 })).toBe(true);
  });

  it.each([
    ["linear", [0, 0, 1, 1]],
    ["CSS ease", [0.25, 0.1, 0.25, 1]],
    ["CSS ease-out", [0, 0, 0.58, 1]],
    ["CSS ease-in-out", [0.42, 0, 0.58, 1]],
    ["Material standard", [0.4, 0, 0.2, 1]],
    ["the Polish default", [0.19, 0.91, 0.38, 1]],
  ])("passes %s", (_name, [x1, y1, x2, y2]) => {
    expect(isEaseInCurve({ x1, y1, x2, y2 })).toBe(false);
  });

  it("skips a curve with x outside 0 to 1, which CSS rejects", () => {
    expect(isEaseInCurve({ x1: 1.5, y1: 0, x2: 1, y2: 1 })).toBe(false);
  });
});

describe("parseCubicBezier", () => {
  it("reads four numbers", () => {
    expect(parseCubicBezier("cubic-bezier(.19, .91, .38, 1)")).toEqual({ x1: 0.19, y1: 0.91, x2: 0.38, y2: 1 });
  });

  it("returns null for variables, wrong counts and other functions", () => {
    expect(parseCubicBezier("cubic-bezier(var(--a), 0, 1, 1)")).toBeNull();
    expect(parseCubicBezier("cubic-bezier(0, 1)")).toBeNull();
    expect(parseCubicBezier("steps(4)")).toBeNull();
  });
});
