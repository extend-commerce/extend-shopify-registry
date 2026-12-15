import { describe, expect, it } from "vitest";

import type { BackendRequest } from "../apis/fetch-stand-in";
import { createOrderLinesServer, createRepairBackend } from "./pos-order-items-server";

const AUTHORIZED = { authorization: "Bearer preview-session-token", "idempotency-key": "key-1" };
const BODY = { orderId: "gid://shopify/Order/5001", note: "Zip is stuck", items: [{ lineItemId: "gid://shopify/LineItem/1", quantity: 1 }] };

function post(headers: Record<string, string>, body: unknown = BODY): BackendRequest {
  return { method: "POST", headers, body };
}

describe("the invented repair backend", () => {
  it("refuses a request without the session token or without an idempotency key", () => {
    const backend = createRepairBackend();

    expect(backend.answer(post({ "idempotency-key": "k" })).status).toBe(401);
    expect(backend.answer(post({ authorization: "Bearer wrong", "idempotency-key": "k" })).status).toBe(401);
    expect(backend.answer(post({ authorization: AUTHORIZED.authorization })).status).toBe(400);
  });

  it("refuses a body with no note or no items", () => {
    const backend = createRepairBackend();

    expect(backend.answer(post(AUTHORIZED, { ...BODY, note: " " })).status).toBe(400);
    expect(backend.answer(post(AUTHORIZED, { ...BODY, items: [] })).status).toBe(400);
  });

  it("answers the same key and body with the same request, and creates one request only", () => {
    const backend = createRepairBackend();

    const first = backend.answer(post(AUTHORIZED));
    const second = backend.answer(post(AUTHORIZED));

    expect(first.body).toMatchObject({ requestId: "RR-1001", accepted: [{ lineItemId: "gid://shopify/LineItem/1" }] });
    expect(second.body).toEqual(first.body);
    expect(backend.answer(post({ ...AUTHORIZED, "idempotency-key": "key-2" })).body).toMatchObject({ requestId: "RR-1002" });
  });

  it("answers 409 when a key comes back with a different body", () => {
    const backend = createRepairBackend();
    backend.answer(post(AUTHORIZED));

    expect(backend.answer(post(AUTHORIZED, { ...BODY, note: "Another note" })).status).toBe(409);
  });

  it("refuses the lines it was told to, with a reason, and accepts the rest", () => {
    const backend = createRepairBackend({ refusedLineNumbers: [2] });
    const items = [
      { lineItemId: "gid://shopify/LineItem/1", quantity: 1 },
      { lineItemId: "gid://shopify/LineItem/2", quantity: 1 },
    ];

    expect(backend.answer(post(AUTHORIZED, { ...BODY, items })).body).toMatchObject({
      accepted: [{ lineItemId: "gid://shopify/LineItem/1" }],
      refused: [{ lineItemId: "gid://shopify/LineItem/2", reason: expect.any(String) }],
    });
  });
});

describe("the invented order", () => {
  it("serves the lines page by page with a cursor, and the last page has none", () => {
    const server = createOrderLinesServer({ lineCount: 120 });
    const first = server({ operationName: "OrderLines", variables: { first: 50, after: null } });
    const last = server({ operationName: "OrderLines", variables: { first: 50, after: "offset:100" } });

    expect(first).toMatchObject({ data: { order: { lineItems: { pageInfo: { hasNextPage: true, endCursor: "offset:50" } } } } });
    expect(last).toMatchObject({ data: { order: { lineItems: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: expect.arrayContaining([expect.objectContaining({ id: "gid://shopify/LineItem/120" })]) } } } });
  });

  it("does not answer an operation it does not know", () => {
    expect(createOrderLinesServer()({ operationName: "Something", variables: {} })).toBeUndefined();
  });
});
