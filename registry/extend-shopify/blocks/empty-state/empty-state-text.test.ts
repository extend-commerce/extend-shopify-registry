import { describe, expect, it } from "vitest";

import { readNothingYetDescription, toSentenceCase } from "./empty-state-text";

describe("toSentenceCase", () => {
  it("capitalises the first letter and leaves the rest alone", () => {
    expect(toSentenceCase("price lists")).toBe("Price lists");
    expect(toSentenceCase("SKU codes")).toBe("SKU codes");
  });

  it("returns an empty string for an empty string", () => {
    expect(toSentenceCase("")).toBe("");
  });
});

describe("readNothingYetDescription", () => {
  it("says what shows up here, from the resource's plural name", () => {
    expect(readNothingYetDescription({ singular: "price list", plural: "price lists" })).toBe(
      "Price lists you create show up here",
    );
  });

  it("uses the resource's own description when it has one", () => {
    expect(
      readNothingYetDescription({ singular: "price list", plural: "price lists", description: "Set prices per customer" }),
    ).toBe("Set prices per customer");
  });
});
