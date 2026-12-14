import { describe, expect, it } from "vitest";

import { describeLayout, readResponsiveClauses } from "./layout-style";

describe("readResponsiveClauses", () => {
  it("reads a condition, a named container and a fallback", () => {
    expect(readResponsiveClauses("@container (inline-size <= 300px) none, base")).toEqual([
      { containerName: undefined, condition: "inline-size <= 300px", value: "none" },
      { containerName: undefined, condition: undefined, value: "base" },
    ]);
    expect(readResponsiveClauses("@container s-default (inline-size > 400px) large none, small")).toEqual([
      { containerName: "s-default", condition: "inline-size > 400px", value: "large none" },
      { containerName: undefined, condition: undefined, value: "small" },
    ]);
  });

  it("keeps commas inside a value's parentheses", () => {
    expect(readResponsiveClauses("@container (inline-size > 400px) repeat(2, 1fr), 1fr")).toEqual([
      { containerName: undefined, condition: "inline-size > 400px", value: "repeat(2, 1fr)" },
      { containerName: undefined, condition: undefined, value: "1fr" },
    ]);
  });
});

describe("describeLayout", () => {
  it("turns a padding shorthand into logical sides", () => {
    const layout = describeLayout({ padding: "large none" }, "box");
    expect(layout.host).toContain("padding-block-start: var(--ext-space-large)");
    expect(layout.host).toContain("padding-inline-start: 0");
    expect(layout.queries).toBe("");
  });

  it("puts the container condition in an at-rule and the fallback on the host", () => {
    const layout = describeLayout({ padding: "@container (inline-size <= 300px) none, base" }, "box");
    expect(layout.host).toContain("padding-block-start: var(--ext-space-base)");
    expect(layout.queries).toContain("@container (inline-size <= 300px)");
    expect(layout.queries).toContain("padding-block-start: 0 !important");
  });

  it("lays a stack out as a row only when its direction is inline", () => {
    expect(describeLayout({ direction: "inline" }, "stack").host).toContain("flex-direction: row");
    expect(describeLayout({}, "stack").host).toContain("flex-direction: column");
  });
});
