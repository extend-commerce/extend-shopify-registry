import { describe, expect, it } from "vitest";

import { describeBorderRadius } from "./border-radius-model";

describe("describeBorderRadius", () => {
  it("gives every corner the one keyword", () => {
    expect(describeBorderRadius("base")).toEqual([
      "border-start-start-radius: var(--pos-space-base)",
      "border-start-end-radius: var(--pos-space-base)",
      "border-end-end-radius: var(--pos-space-base)",
      "border-end-start-radius: var(--pos-space-base)",
    ]);
  });

  it("reads two keywords as start-start with end-end, then start-end with end-start", () => {
    expect(describeBorderRadius("base none")).toEqual([
      "border-start-start-radius: var(--pos-space-base)",
      "border-start-end-radius: 0",
      "border-end-end-radius: var(--pos-space-base)",
      "border-end-start-radius: 0",
    ]);
  });

  it("reads three keywords, the middle one covering start-end and end-start", () => {
    expect(describeBorderRadius("base none large")).toEqual([
      "border-start-start-radius: var(--pos-space-base)",
      "border-start-end-radius: 0",
      "border-end-end-radius: var(--pos-space-large)",
      "border-end-start-radius: 0",
    ]);
  });

  it("reads four keywords one per corner, and max as fully round", () => {
    expect(describeBorderRadius("base none large max")).toEqual([
      "border-start-start-radius: var(--pos-space-base)",
      "border-start-end-radius: 0",
      "border-end-end-radius: var(--pos-space-large)",
      "border-end-start-radius: var(--pos-radius-pill)",
    ]);
  });

  it("writes nothing when no radius is set", () => {
    expect([describeBorderRadius(undefined), describeBorderRadius("")]).toEqual([[], []]);
  });
});
