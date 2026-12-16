import { describe, expect, it } from "vitest";

import { buildRepairBody, createIdempotencyKey, interpretReply, omitKeys, readLinePage, readQuantity, readRepairAnswer, toOrderGid } from "@/registry/extend-shopify/pos/pos-order-items-action/src/ActionModal";

const LINE_A = "gid://shopify/LineItem/1";
const LINE_B = "gid://shopify/LineItem/2";
const LINE_C = "gid://shopify/LineItem/3";

function page(nodes: unknown[], pageInfo: unknown) {
  return { order: { lineItems: { nodes, pageInfo } } };
}

describe("reading a page of order lines", () => {
  it("keeps the lines that have units left, in order, and gives no cursor on the last page", () => {
    const answer = readLinePage(
      page(
        [
          { id: LINE_A, name: "Wool overcoat, charcoal / M", currentQuantity: 1 },
          { id: LINE_B, name: "Silk scarf, rust", currentQuantity: 0 },
          { id: LINE_C, name: "Canvas tote, natural", currentQuantity: 3 },
        ],
        { hasNextPage: false, endCursor: "x" },
      ),
    );

    expect(answer).toEqual({
      lines: [
        { id: LINE_A, name: "Wool overcoat, charcoal / M", quantity: 1 },
        { id: LINE_C, name: "Canvas tote, natural", quantity: 3 },
      ],
      nextCursor: null,
    });
  });

  it("gives the cursor of the next page when there is one", () => {
    expect(readLinePage(page([], { hasNextPage: true, endCursor: "offset:50" })).nextCursor).toBe("offset:50");
  });

  it("refuses an answer it cannot read, and says the order is missing when Shopify has none", () => {
    expect(() => readLinePage({ order: null })).toThrow("reason_no_order");
    expect(() => readLinePage(page([{ id: LINE_A, name: "Tote", currentQuantity: -1 }], { hasNextPage: false }))).toThrow("reason_unexpected");
    expect(() => readLinePage(page([{ id: LINE_A, name: "Tote", currentQuantity: 1.5 }], { hasNextPage: false }))).toThrow("reason_unexpected");
    expect(() => readLinePage(page([], { hasNextPage: true, endCursor: null }))).toThrow("reason_unexpected");
    expect(() => readLinePage({})).toThrow("reason_unexpected");
  });
});

describe("quantities", () => {
  it("accepts a whole number from 1 to the units on the line", () => {
    expect(readQuantity("1", 3)).toBe(1);
    expect(readQuantity(" 3 ", 3)).toBe(3);
    expect(readQuantity("0", 3)).toBeNull();
    expect(readQuantity("4", 3)).toBeNull();
    expect(readQuantity("1.5", 3)).toBeNull();
    expect(readQuantity("", 3)).toBeNull();
    expect(readQuantity("two", 3)).toBeNull();
  });
});

describe("the request", () => {
  it("names the order and the lines by global ID and trims the note", () => {
    expect(toOrderGid(5001)).toBe("gid://shopify/Order/5001");
    expect(buildRepairBody(5001, "  Zip is stuck  ", [{ lineItemId: LINE_A, quantity: 2 }])).toEqual({
      orderId: "gid://shopify/Order/5001",
      note: "Zip is stuck",
      items: [{ lineItemId: LINE_A, quantity: 2 }],
    });
  });

  it("makes a different idempotency key every time", () => {
    expect(createIdempotencyKey()).not.toBe(createIdempotencyKey());
  });

  it("drops the named keys and leaves the record it was given alone", () => {
    const record = { a: 1, b: 2, c: 3 };

    expect(omitKeys(record, ["a", "c"])).toEqual({ b: 2 });
    expect(record).toEqual({ a: 1, b: 2, c: 3 });
  });
});

describe("what the backend answered", () => {
  it("separates the lines it accepted from the ones it refused, with the reason", () => {
    const answer = readRepairAnswer({ accepted: [{ lineItemId: LINE_A }], refused: [{ lineItemId: LINE_B, reason: "Repairs are paused" }] }, [LINE_A, LINE_B]);

    expect(answer).toEqual({ sentIds: [LINE_A], refused: [{ id: LINE_B, reason: "Repairs are paused" }] });
  });

  it("treats a requested line it does not mention as not accepted, and ignores a line nobody asked about", () => {
    const answer = readRepairAnswer({ accepted: [{ lineItemId: LINE_A }, { lineItemId: LINE_C }], refused: [] }, [LINE_A, LINE_B]);

    expect(answer).toEqual({ sentIds: [LINE_A], refused: [{ id: LINE_B, reason: null }] });
  });

  it("lets a refusal win when a line is in both lists, and gives no reason when it sends none", () => {
    const answer = readRepairAnswer({ accepted: [{ lineItemId: LINE_A }], refused: [{ lineItemId: LINE_A, reason: " " }] }, [LINE_A]);

    expect(answer).toEqual({ sentIds: [], refused: [{ id: LINE_A, reason: null }] });
  });

  it("says a success answer it cannot read may still have created the request", () => {
    expect(() => readRepairAnswer({ ok: true }, [LINE_A])).toThrow("reason_unexpected");
    expect(captureError(() => readRepairAnswer(null, [LINE_A]))).toMatchObject({ isOutcomeUnknown: true });
  });
});

function captureError(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("It did not throw.");
}

describe("what the HTTP status says about whether a request was created", () => {
  it.each([
    [500, "reason_server", true],
    [503, "reason_server", true],
    [401, "reason_unauthorized", false],
    [403, "reason_unauthorized", false],
    [409, "reason_conflict", false],
  ])("status %i is %s and the outcome is unknown: %s", (status, message, isOutcomeUnknown) => {
    expect(captureError(() => interpretReply(status, null, [LINE_A]))).toMatchObject({ message, isOutcomeUnknown });
  });

  it("shows the app's own words for another 4xx, as a refusal that created nothing", () => {
    expect(captureError(() => interpretReply(400, { error: "Repairs aren’t open yet" }, [LINE_A]))).toMatchObject({ message: "Repairs aren’t open yet", isOutcomeUnknown: false });
    expect(captureError(() => interpretReply(422, {}, [LINE_A]))).toMatchObject({ message: "reason_refused", isOutcomeUnknown: false });
  });

  it("reads the per-line answer of a 200", () => {
    expect(interpretReply(200, { accepted: [{ lineItemId: LINE_A }], refused: [] }, [LINE_A])).toEqual({ sentIds: [LINE_A], refused: [] });
  });
});
