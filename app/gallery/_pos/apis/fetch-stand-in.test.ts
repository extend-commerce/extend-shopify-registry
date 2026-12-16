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

describe("the fetch stand-in with a server", () => {
  const server = ({ operationName, variables }: { operationName: string; variables: unknown }) =>
    operationName === "PagedThings" ? { data: { echoed: variables } } : undefined;

  it("answers an operation with no fixture from the server, with the request's variables", async () => {
    const query = "query PagedThings($after: String) { things(after: $after) { id } }";
    const body = JSON.stringify({ query, variables: { after: "cursor-2" } });
    const response = await createFetchStandIn({ graphql, server })(DIRECT_API_URL, { method: "POST", body });
    expect(await response.json()).toEqual({ data: { echoed: { after: "cursor-2" } } });
  });

  it("lets a fixture win over the server for the same operation", async () => {
    const response = await createFetchStandIn({ graphql, server: () => ({ data: { customer: null } }) })(DIRECT_API_URL, requestFor(QUERY));
    expect(await response.json()).toEqual(graphql.LoyaltyPoints);
  });

  it("rejects an operation that neither a fixture nor the server knows", async () => {
    await expect(createFetchStandIn({ graphql, server })(DIRECT_API_URL, requestFor("mutation PointsReset { reset }"))).rejects.toThrow('no fixture for the GraphQL operation "PointsReset"');
  });
});

describe("the fetch stand-in with a delay on one operation", () => {
  it("makes only that operation wait", async () => {
    vi.useFakeTimers();
    const slowGraphql = { ...graphql, PointsReset: { data: { reset: true }, delayMs: 4000 } };
    const stand = createFetchStandIn({ graphql: slowGraphql });
    const fast = await stand(DIRECT_API_URL, requestFor(QUERY));
    expect(await fast.json()).toEqual(graphql.LoyaltyPoints);

    const slow = stand(DIRECT_API_URL, requestFor("mutation PointsReset { reset }"));
    const settled = vi.fn();
    void slow.then(settled);
    await vi.advanceTimersByTimeAsync(3999);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalledTimes(1);
    expect(await (await slow).json()).toEqual({ data: { reset: true } });
  });
});

describe("readOperationName", () => {
  it("reads the name of a query or a mutation", () => {
    expect(readOperationName(QUERY)).toBe("LoyaltyPoints");
    expect(readOperationName("mutation SaveNote { x }")).toBe("SaveNote");
    expect(readOperationName("{ shop { name } }")).toBeNull();
  });

  it("answers a call to the app's backend from the backend stand-in, with the headers lower-cased", async () => {
    const answer = vi.fn(() => ({ status: 202, body: { ok: true } }));
    const fetchStandIn = createFetchStandIn({ graphql, backend: { url: "https://app.example.com/api/repairs", answer } });

    const response = await fetchStandIn("https://app.example.com/api/repairs", { method: "post", headers: { Authorization: "Bearer abc", "Idempotency-Key": "k1" }, body: JSON.stringify({ items: [] }) });

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ ok: true });
    expect(answer).toHaveBeenCalledWith({ method: "POST", headers: { authorization: "Bearer abc", "idempotency-key": "k1" }, body: { items: [] } });
  });

  it("still rejects a URL that is neither the Direct API nor the backend, and names both", async () => {
    const fetchStandIn = createFetchStandIn({ graphql, backend: { url: "https://app.example.com/api/repairs", answer: () => ({ status: 200, body: {} }) } });

    await expect(fetchStandIn("https://elsewhere.example.com/x", { method: "POST", body: "{}" })).rejects.toThrow("https://app.example.com/api/repairs");
  });

  it("rejects a backend call like a failed fetch when the state is offline, and waits when the backend is slow", async () => {
    const backend = { url: "https://app.example.com/api/repairs", answer: () => ({ status: 200, body: {}, delayMs: 500 }) };
    await expect(createFetchStandIn({ graphql, backend, isOffline: true })(backend.url, { method: "POST", body: "{}" })).rejects.toThrow(TypeError);

    vi.useFakeTimers();
    const pending = createFetchStandIn({ graphql, backend })(backend.url, { method: "POST", body: "{}" });
    let isSettled = false;
    void pending.then(() => {
      isSettled = true;
    });
    await vi.advanceTimersByTimeAsync(499);
    expect(isSettled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).status).toBe(200);
  });
});
