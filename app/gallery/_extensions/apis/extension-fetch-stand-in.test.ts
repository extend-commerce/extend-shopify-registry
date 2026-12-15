import { describe, expect, it, vi } from "vitest";

import { createExtensionFetchStandIn, type ExtensionFetchSettings } from "./extension-fetch-stand-in";

const STOREFRONT = "shopify:storefront/api/2026-10/graphql.json";
const CUSTOMER_ACCOUNT = "shopify://customer-account/api/2026-10/graphql.json";
const SURVEY = "https://app.example.com/survey";

function createFetch(overrides: Partial<ExtensionFetchSettings> = {}) {
  return createExtensionFetchStandIn({
    graphql: { Offers: { data: { products: [] } }, Orders: { data: { orders: [{ id: 1 }] } } },
    appServer: { [`POST ${SURVEY}`]: { body: { saved: true } }, [`GET ${SURVEY}/slow`]: { body: {}, delayMs: 50 }, [`GET ${SURVEY}/down`]: { rejectWith: "connect ECONNREFUSED" }, [`GET ${SURVEY}/broken`]: { status: 503, body: { message: "Busy" } } },
    capabilities: ["api_access", "network_access"],
    ...overrides,
  });
}

function post(query: string): RequestInit {
  return { method: "POST", body: JSON.stringify({ query }) };
}

describe("the GraphQL endpoints", () => {
  it("answers the Storefront protocol by operation name", async () => {
    const response = await createFetch()(STOREFRONT, post("query Offers { products { id } }"));
    expect(await response.json()).toEqual({ data: { products: [] } });
  });

  it("answers the Customer Account API, with or without the double slash", async () => {
    for (const url of [CUSTOMER_ACCOUNT, "shopify:customer-account/api/2026-10/graphql.json"]) {
      const response = await createFetch({ capabilities: [] })(url, post("query Orders { orders { id } }"));
      expect(await response.json()).toEqual({ data: { orders: [{ id: 1 }] } });
    }
  });

  it("needs api_access for the Storefront API and no capability for the Customer Account API", async () => {
    const fetchStandIn = createFetch({ capabilities: [] });
    await expect(fetchStandIn(STOREFRONT, post("query Offers { products { id } }"))).rejects.toThrow("api_access");
    await expect(fetchStandIn(CUSTOMER_ACCOUNT, post("query Orders { orders { id } }"))).resolves.toBeInstanceOf(Response);
  });

  it("rejects an operation it has no fixture for, and names it", async () => {
    await expect(createFetch()(STOREFRONT, post("query Unknown { shop { name } }"))).rejects.toThrow('no fixture for the GraphQL operation "Unknown"');
  });

  it("rejects the POS Direct API URL, since this surface does not have it", async () => {
    await expect(createFetch()("shopify:admin/api/graphql.json", post("query Offers { shop { name } }"))).rejects.toThrow("The preview has no network");
  });
});

describe("the app server", () => {
  it("answers a route by method and URL, and tells the observer what was sent", async () => {
    const onAppServerRequest = vi.fn();
    const response = await createFetch({ onAppServerRequest })(SURVEY, { method: "POST", body: JSON.stringify({ score: 4 }) });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ saved: true });
    expect(onAppServerRequest).toHaveBeenCalledWith({ method: "POST", url: SURVEY, body: '{"score":4}' });
  });

  it("needs network_access", async () => {
    await expect(createFetch({ capabilities: ["api_access"] })(SURVEY, { method: "POST" })).rejects.toThrow("network_access");
  });

  it("rejects a route it has no answer for, and says how to add one", async () => {
    await expect(createFetch()(`${SURVEY}/other`)).rejects.toThrow("Add it to the scenario's appServer");
  });

  it("answers with the route's own status, wait, or dropped connection", async () => {
    const fetchStandIn = createFetch();
    expect((await fetchStandIn(`${SURVEY}/broken`)).status).toBe(503);
    await expect(fetchStandIn(`${SURVEY}/down`)).rejects.toThrow("ECONNREFUSED");
    vi.useFakeTimers();
    const pending = fetchStandIn(`${SURVEY}/slow`);
    await vi.advanceTimersByTimeAsync(50);
    expect((await pending).status).toBe(200);
    vi.useRealTimers();
  });

  it("fails every route with a server error, or drops the connection, when the state asks", async () => {
    const failing = await createFetch({ failureMessage: "The survey service is down" })(SURVEY, { method: "POST" });
    expect(failing.status).toBe(500);
    expect(await failing.json()).toEqual({ message: "The survey service is down" });
    await expect(createFetch({ isOffline: true })(SURVEY, { method: "POST" })).rejects.toThrow("offline");
  });

  it("rejects a URL that is neither an API nor an app server", async () => {
    await expect(createFetch()("file:///etc/passwd")).rejects.toThrow("The preview has no network");
  });
});
