import { describe, expect, it } from "vitest";

import { flattenRow } from "./flatten-row";

describe("flattenRow", () => {
  it("flattens a nested object one level, joining keys with a dot", () => {
    expect(flattenRow({ id: 1, customer: { name: "Ada", email: "ada@example.com" } })).toEqual({
      id: 1,
      "customer.name": "Ada",
      "customer.email": "ada@example.com",
    });
  });

  it("goes one level only, so a deeper object stays an object", () => {
    expect(flattenRow({ a: { b: { c: 1 } } })).toEqual({ "a.b": { c: 1 } });
  });

  it("keeps an array whole, because a column shows its count", () => {
    expect(flattenRow({ tags: ["a", "b"] })).toEqual({ tags: ["a", "b"] });
  });

  it("keeps a money object whole", () => {
    const total = { amount: "10.0", currencyCode: "USD" };

    expect(flattenRow({ total })).toEqual({ total });
  });

  it("keeps an empty object, which reads as an empty value", () => {
    expect(flattenRow({ meta: {} })).toEqual({ meta: {} });
  });

  it("keeps the first value when two fields end up with the same key", () => {
    expect(flattenRow({ "customer.name": "Grace", customer: { name: "Ada" } })).toEqual({ "customer.name": "Grace" });
  });

  it("keeps fields named like Object.prototype members", () => {
    const flat = flattenRow({ constructor: "Acme", toString: "x", customer: { hasOwnProperty: 1 } });

    expect(Object.keys(flat)).toEqual(["constructor", "toString", "customer.hasOwnProperty"]);
    expect(flat.constructor).toBe("Acme");
  });

  it("keeps a __proto__ field as plain data", () => {
    const flat = flattenRow(JSON.parse('{"__proto__": {"a": 1}, "b": 2}'));

    expect(Object.keys(flat)).toEqual(["__proto__.a", "b"]);
  });

  it("does not change the row it is given", () => {
    const row = { customer: { name: "Ada" } };

    flattenRow(row);

    expect(row).toEqual({ customer: { name: "Ada" } });
  });
});
