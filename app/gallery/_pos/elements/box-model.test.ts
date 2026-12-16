import { describe, expect, it } from "vitest";

import { describePadding, describeSize, resolvePadding, toSpaceValue } from "./box-model";

describe("toSpaceValue", () => {
  it("maps a keyword to its look token and none to zero", () => {
    expect(toSpaceValue("large-100")).toBe("var(--pos-space-large-100)");
    expect(toSpaceValue("none")).toBe("0");
  });
});

describe("resolvePadding", () => {
  it("applies one value to every side", () => {
    expect(resolvePadding({ padding: "base" })).toEqual({ blockStart: "base", inlineEnd: "base", blockEnd: "base", inlineStart: "base" });
  });

  it("reads two values as block then inline, as Shopify documents", () => {
    expect(resolvePadding({ padding: "large none" })).toEqual({ blockStart: "large", inlineEnd: "none", blockEnd: "large", inlineStart: "none" });
  });

  it("reads three values as block-start, inline, block-end", () => {
    expect(resolvePadding({ padding: "large none small" })).toEqual({ blockStart: "large", inlineEnd: "none", blockEnd: "small", inlineStart: "none" });
  });

  it("reads four values as block-start, inline-end, block-end, inline-start", () => {
    expect(resolvePadding({ padding: "large none small base" })).toEqual({ blockStart: "large", inlineEnd: "none", blockEnd: "small", inlineStart: "base" });
  });

  it("lets an axis pair override the shorthand and a single side override the pair", () => {
    const sides = resolvePadding({ padding: "base", paddingBlock: "large small", paddingBlockEnd: "none", paddingInline: "none" });
    expect(sides).toEqual({ blockStart: "large", inlineEnd: "none", blockEnd: "none", inlineStart: "none" });
  });

  it("ignores empty strings, which mean no override", () => {
    expect(resolvePadding({ padding: "base", paddingBlockStart: "" }).blockStart).toBe("base");
  });
});

describe("describePadding", () => {
  it("writes logical CSS declarations from the look tokens and leaves unset sides out", () => {
    expect(describePadding({ paddingInlineStart: "small" })).toEqual(["padding-inline-start: var(--pos-space-small)"]);
  });
});

describe("describeSize", () => {
  it("writes the sizes that are set", () => {
    expect(describeSize({ inlineSize: "50%", maxBlockSize: "none", minInlineSize: "120px" })).toEqual([
      "inline-size: 50%",
      "min-inline-size: 120px",
      "max-block-size: none",
    ]);
  });
});
