// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { createFetchStandIn, readOperationName } from "./fetch-stand-in";

const DIRECT_API_URL = "shopify:admin/api/graphql.json";
const QUERY = "query LoyaltyPoints($id: ID!) { customer(id: $id) { loyaltyPoints } }";
const graphql = { LoyaltyPoints: { data: { customer: { loyaltyPoints: 1280 } } } };

function requestFor(query: string): RequestInit {
  return { method: "POST", body: JSON.stringify({ query, variables: { id: "gid://shopify/Customer/1" } }) };
}

afterEach(() => vi.useRealTimers());

describe("the fetch stand-in", () => {
  it("answers the Direct API from the fixture of the operation name", async () => {
    const response = await createFetchStandIn({ graphql })(DIRECT_API_URL, requestFor(QUERY));
    expect(response.ok).toBe(true);
    expect(await response.json()).toEqual(graphql.LoyaltyPoints);
  });

  it("answers the versioned Direct API URL too", async () => {
    const response = await createFetchStandIn({ graphql })("shopify:admin/api/2026-10/graphql.json", requestFor(QUERY));
    expect(response.ok).toBe(true);
  });

  it("rejects an operation with no fixture and names it", async () => {
    await expect(createFetchStandIn({ graphql })(DIRECT_API_URL, requestFor("mutation PointsReset { reset }"))).rejects.toThrow('no fixture for the GraphQL operation "PointsReset"');
  });

  it("rejects an operation with no name", async () => {
    await expect(createFetchStandIn({ graphql })(DIRECT_API_URL, requestFor("{ customer { id } }"))).rejects.toThrow("name the operation");
  });

  it("rejects every other URL as having no network", async () => {
    await expect(createFetchStandIn({ graphql })("https://example.com/points")).rejects.toThrow("The preview has no network");
  });

  it("rejects like a failed fetch when the state is offline", async () => {
    await expect(createFetchStandIn({ graphql, isOffline: true })(DIRECT_API_URL, requestFor(QUERY))).rejects.toThrow(TypeError);
  });

  it("answers a forced failure with a server error and its message", async () => {
    const response = await createFetchStandIn({ graphql, failureMessage: "Service down" })(DIRECT_API_URL, requestFor(QUERY));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ errors: [{ message: "Service down" }] });
  });

  it("waits for the delay before it answers", async () => {
    vi.useFakeTimers();
    const pending = createFetchStandIn({ graphql, delayMs: 1500 })(DIRECT_API_URL, requestFor(QUERY));
    const settled = vi.fn();
    void pending.then(settled);
    await vi.advanceTimersByTimeAsync(1499);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalledTimes(1);
  });
});

describe("readOperationName", () => {
  it("reads the name of a query or a mutation", () => {
    expect(readOperationName(QUERY)).toBe("LoyaltyPoints");
    expect(readOperationName("mutation SaveNote { x }")).toBe("SaveNote");
    expect(readOperationName("{ shop { name } }")).toBeNull();
  });
});
