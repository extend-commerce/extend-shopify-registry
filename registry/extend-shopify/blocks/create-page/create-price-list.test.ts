import { describe, expect, it, vi } from "vitest";

import {
  CREATE_SAVE_TIMEOUT_MS,
  CreateSaveTimeoutError,
  createIdempotencyKeyHolder,
  EMPTY_CREATE_PRICE_LIST,
  mergeKnownProducts,
  productsForSelection,
  readCreateSaveFailure,
  toProductSelection,
  toCreatePriceListDraft,
  validateCreatePriceList,
  withCreateTimeout,
  type CreatePriceListFields,
} from "./create-price-list";
import { areValuesEqual } from "@/registry/extend-shopify/hooks/use-save-bar-form";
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
  variantIds: ["gid://shopify/ProductVariant/1", "gid://shopify/ProductVariant/2"],
  variantTitles: ["Small", "Large"],
};

const SMALL_ONLY: ProductPick = {
  ...SWEATER,
  variantIds: ["gid://shopify/ProductVariant/1"],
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
    const fields: CreatePriceListFields = { ...VALID, percentOff: "15", productSelection: [...toProductSelection([SWEATER]), "missing"] };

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
    const fields: CreatePriceListFields = { ...VALID, adjustment: "percent", percentOff: "15", productSelection: [] };

    expect(toCreatePriceListDraft(fields, []).percentOff).toBe("15");
  });
});

describe("mergeKnownProducts", () => {
  it("replaces a product the form already knows when the same product and variants come back with a new title", () => {
    const renamed = { ...SWEATER, title: "Blue sweater, large" };

    expect(mergeKnownProducts([SWEATER], [renamed]).map((product) => product.title)).toEqual(["Blue sweater, large"]);
  });

  it("keeps both versions of a product whose variants changed, so Discard can bring the first back", () => {
    expect(mergeKnownProducts([SWEATER], [SMALL_ONLY])).toEqual([SWEATER, SMALL_ONLY]);
  });
});

describe("productsForSelection", () => {
  it("follows the selection order and skips an entry with no product", () => {
    expect(productsForSelection(["missing", ...toProductSelection([SWEATER])], [SWEATER])).toEqual([SWEATER]);
  });

  it("gives the version of the product with the variants that were selected", () => {
    const known = [SWEATER, SMALL_ONLY];

    expect(productsForSelection(toProductSelection([SMALL_ONLY]), known)).toEqual([SMALL_ONLY]);
    expect(productsForSelection(toProductSelection([SWEATER]), known)).toEqual([SWEATER]);
  });
});

describe("the form's product selection", () => {
  it("differs when only the selected variants of a product differ, so the save bar shows", () => {
    const saved = { ...VALID, productSelection: toProductSelection([SWEATER]) };
    const variantsChanged = { ...VALID, productSelection: toProductSelection([SMALL_ONLY]) };

    expect(areValuesEqual(variantsChanged, saved)).toBe(false);
    expect(areValuesEqual({ ...saved }, saved)).toBe(true);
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
