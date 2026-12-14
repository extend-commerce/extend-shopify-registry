import { describe, expect, it } from "vitest";

import type { KeywordPropSpec } from "./element-spec";
import { isLengthValue, normalizePropValue, readAttributeValue } from "./prop-values";

const GAP: KeywordPropSpec = { type: "keyword", values: ["none", "small", "base"], maxParts: 2 };
const SIZE: KeywordPropSpec = { type: "keyword", values: ["auto"], allowsLength: true };
const ALIGN: KeywordPropSpec = { type: "keyword", values: ["center", "start"], modifiers: ["safe"], maxParts: 2 };

describe("isLengthValue", () => {
  it("accepts pixel and percentage lengths and a bare zero", () => {
    expect(["0", "120px", "12.5px", "50%", "-4px"].every(isLengthValue)).toBe(true);
  });

  it("rejects units the types do not allow and text that is not a length", () => {
    expect(["12em", "px", "10", "auto", "1 px"].some(isLengthValue)).toBe(false);
  });
});

describe("normalizePropValue", () => {
  it("treats an empty string, null and undefined as not set", () => {
    expect([undefined, null, ""].map((value) => normalizePropValue("s-box", "padding", GAP, value))).toEqual([undefined, undefined, undefined]);
  });

  it("accepts a keyword and a shorthand of keywords", () => {
    expect(normalizePropValue("s-stack", "gap", GAP, "small")).toBe("small");
    expect(normalizePropValue("s-stack", "gap", GAP, "small   base")).toBe("small base");
  });

  it("rejects a keyword the types do not list and names the allowed ones", () => {
    expect(() => normalizePropValue("s-stack", "gap", GAP, "huge")).toThrow('<s-stack> gap does not accept "huge". Allowed: none, small, base');
  });

  it("rejects a shorthand with more words than the types allow", () => {
    expect(() => normalizePropValue("s-stack", "gap", GAP, "small base none")).toThrow(RangeError);
  });

  it("accepts a container query, a span and an inset only where the types allow that form", () => {
    const responsive = { ...SIZE, forms: ["container", "span", "inset"] as const };
    expect(normalizePropValue("s-box", "padding", responsive, "@container (inline-size <= 300px) none, base")).toBe("@container (inline-size <= 300px) none, base");
    expect(normalizePropValue("s-grid-item", "gridColumn", responsive, "span 2")).toBe("span 2");
    expect(normalizePropValue("s-box", "insetBlock", responsive, "auto 12px")).toBe("auto 12px");
    expect(() => normalizePropValue("s-stack", "gap", GAP, "@container (inline-size > 400px) base")).toThrow(RangeError);
  });

  it("accepts a length only where the types allow one", () => {
    expect(normalizePropValue("s-box", "blockSize", SIZE, "120px")).toBe("120px");
    expect(() => normalizePropValue("s-stack", "gap", GAP, "120px")).toThrow(RangeError);
  });

  it("accepts a modifier next to a keyword but not alone", () => {
    expect(normalizePropValue("s-stack", "alignItems", ALIGN, "safe center")).toBe("safe center");
    expect(() => normalizePropValue("s-stack", "alignItems", ALIGN, "unsafe")).toThrow(RangeError);
  });

  it("rejects a keyword property that is not a string", () => {
    expect(() => normalizePropValue("s-box", "padding", GAP, 8)).toThrow(TypeError);
  });

  it("coerces booleans and numbers and rejects a number that is not one", () => {
    expect(normalizePropValue("s-tab", "disabled", { type: "boolean" }, 1)).toBe(true);
    expect(normalizePropValue("s-x", "rows", { type: "number" }, "3")).toBe(3);
    expect(() => normalizePropValue("s-x", "rows", { type: "number" }, "many")).toThrow(TypeError);
  });

  it("passes objects through untouched", () => {
    const rows = [{ id: "a" }];
    expect(normalizePropValue("s-pos-list", "rows", { type: "object" }, rows)).toBe(rows);
  });
});

describe("readAttributeValue", () => {
  it("reads a boolean attribute as on whenever it is present", () => {
    const spec = { type: "boolean" } as const;
    expect([readAttributeValue(spec, ""), readAttributeValue(spec, null), readAttributeValue(spec, "false")]).toEqual([true, false, false]);
  });

  it("hands other attributes through as text", () => {
    expect(readAttributeValue({ type: "string" }, "Hello")).toBe("Hello");
  });
});
