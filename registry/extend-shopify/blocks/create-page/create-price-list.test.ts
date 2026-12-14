import { describe, expect, it, vi } from "vitest";

import {
  CREATE_SAVE_TIMEOUT_MS,
  CreateSaveTimeoutError,
  createIdempotencyKeyHolder,
  EMPTY_CREATE_PRICE_LIST,
  mergeKnownProducts,
  productsForIds,
  readCreateSaveFailure,
  toCreatePriceListDraft,
  validateCreatePriceList,
  withCreateTimeout,
  type CreatePriceListFields,
} from "./create-price-list";
import { type ProductPick } from "../products-section/product-picks";

const VALID: CreatePriceListFields = {
  ...EMPTY_CREATE_PRICE_LIST,
  name: "Spring wholesale",
  description: "Prices for the spring catalog",
  catalogUrl: "https://example.com/prices",
};

const SWEATER: ProductPick = {
  id: "gid://shopify/Product/1",
  title: "Blue sweater",
  variantIds: [],
  variantTitles: ["Small"],
};

describe("validateCreatePriceList", () => {
  it("accepts a named price list with a full URL and no percent while the adjustment is not percent off", () => {
    expect(validateCreatePriceList(VALID)).toEqual({});
    expect(validateCreatePriceList({ ...VALID, percentOff: "nope" })).toEqual({});
  });

  it("asks for a name when it is empty or only spaces", () => {
    expect(validateCreatePriceList({ ...VALID, name: "   " }).name).toBe("Enter a price list name");
  });

  it.each(["", "example.com", "notes", "ftp://example.com/prices"])("rejects %j as a catalog page", (catalogUrl) => {
    expect(validateCreatePriceList({ ...VALID, catalogUrl }).catalogUrl).toBe(
      "Enter a full URL, like https://example.com/prices",
    );
  });

  it("accepts an http URL with spaces around it", () => {
    expect(validateCreatePriceList({ ...VALID, catalogUrl: "  http://example.com/prices  " })).toEqual({});
  });

  it("asks for a percent only after the merchant chooses percent off", () => {
    const percentOff = { ...VALID, adjustment: "percent" as const, percentOff: "" };

    expect(validateCreatePriceList(percentOff).percentOff).toBe("Enter a percent from 0 to 100");
    expect(validateCreatePriceList({ ...percentOff, percentOff: "0" })).toEqual({});
    expect(validateCreatePriceList({ ...percentOff, percentOff: "100" })).toEqual({});
    expect(validateCreatePriceList({ ...percentOff, percentOff: "101" }).percentOff).toBe("Enter a percent from 0 to 100");
  });
});

describe("toCreatePriceListDraft", () => {
  it("keeps the products in list order and drops a percent that the form is not showing", () => {
    const fields: CreatePriceListFields = { ...VALID, percentOff: "15", productIds: [SWEATER.id, "missing"] };

    expect(toCreatePriceListDraft(fields, [SWEATER])).toEqual({
      name: VALID.name,
      description: VALID.description,
      catalogUrl: VALID.catalogUrl,
      adjustment: "none",
      percentOff: "",
      products: [SWEATER],
    });
  });

  it("sends the percent when the adjustment is percent off", () => {
    const fields: CreatePriceListFields = { ...VALID, adjustment: "percent", percentOff: "15", productIds: [] };

    expect(toCreatePriceListDraft(fields, []).percentOff).toBe("15");
  });
});

describe("mergeKnownProducts", () => {
  it("keeps a product the form already knows and replaces it when the same id comes back with a new title", () => {
    const renamed = { ...SWEATER, title: "Blue sweater, large" };

    expect(mergeKnownProducts([SWEATER], [renamed]).map((product) => product.title)).toEqual(["Blue sweater, large"]);
  });
});

describe("productsForIds", () => {
  it("follows the id order and skips an id with no product", () => {
    expect(productsForIds(["missing", SWEATER.id], [SWEATER])).toEqual([SWEATER]);
  });
});

describe("withCreateTimeout", () => {
  it("returns the create when it finishes within 10 seconds", async () => {
    vi.useFakeTimers();
    const request = new Promise<string>((resolve) => setTimeout(() => resolve("created"), 1_000));
    const timed = withCreateTimeout(request);

    await vi.advanceTimersByTimeAsync(1_000);

    await expect(timed).resolves.toBe("created");
    vi.useRealTimers();
  });

  it("passes on a failure that arrives before the timeout", async () => {
    vi.useFakeTimers();
    const request = Promise.reject(new Error("offline"));

    await expect(withCreateTimeout(request)).rejects.toThrow("offline");
    expect(readCreateSaveFailure(new Error("offline"))).toBe("failed");
    vi.useRealTimers();
  });

  it("rejects at 10 seconds without cancelling the request, and calls that unfinished", async () => {
    vi.useFakeTimers();
    let settled = false;
    const request = new Promise<void>((resolve) => {
      setTimeout(() => {
        settled = true;
        resolve();
      }, CREATE_SAVE_TIMEOUT_MS + 5_000);
    });
    const timed = withCreateTimeout(request);
    const expectation = expect(timed).rejects.toBeInstanceOf(CreateSaveTimeoutError);

    await vi.advanceTimersByTimeAsync(CREATE_SAVE_TIMEOUT_MS);

    await expectation;
    expect(settled).toBe(false);
    expect(readCreateSaveFailure(new CreateSaveTimeoutError())).toBe("unfinished");

    await vi.advanceTimersByTimeAsync(5_000);
    expect(settled).toBe(true);
    vi.useRealTimers();
  });
});

describe("createIdempotencyKeyHolder", () => {
  function sequentialKeys(): () => string {
    let count = 0;
    return () => `key-${(count += 1)}`;
  }

  it("makes the key when the form opens and gives the same key to every retry", () => {
    const makeKey = vi.fn(sequentialKeys());
    const holder = createIdempotencyKeyHolder(makeKey);

    expect(makeKey).toHaveBeenCalledTimes(1);
    expect(holder.read()).toBe("key-1");
    expect(holder.read()).toBe("key-1");
    expect(makeKey).toHaveBeenCalledTimes(1);
  });

  it("makes a new key only after a create succeeded, so the next price list is a different one", () => {
    const holder = createIdempotencyKeyHolder(sequentialKeys());

    holder.renew();

    expect(holder.read()).toBe("key-2");
  });

  it("makes a different key for every form with the default key maker", () => {
    expect(createIdempotencyKeyHolder().read()).not.toBe(createIdempotencyKeyHolder().read());
  });
});
