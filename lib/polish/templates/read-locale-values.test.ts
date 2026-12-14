import { describe, expect, it } from "vitest";

import { readLocaleValues } from "./read-locale-values";

describe("readLocaleValues", () => {
  it("reads every string of a flat locale file in order", () => {
    expect(readLocaleValues('{"heading":"Apply loyalty discount","button":"Apply discount"}')).toEqual([
      "Apply loyalty discount",
      "Apply discount",
    ]);
  });

  it("reads each plural form of a key", () => {
    const content = '{"items":{"zero":"No items","one":"{{count}} item","other":"{{count}} items"}}';

    expect(readLocaleValues(content)).toEqual(["No items", "{{count}} item", "{{count}} items"]);
  });

  it("refuses a locale file that holds a number or a list", () => {
    expect(() => readLocaleValues('{"count":3}')).toThrow("only strings");
    expect(() => readLocaleValues('{"items":["a"]}')).toThrow("only strings");
  });
});
