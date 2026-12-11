import { describe, expect, it } from "vitest";

import { getDetailPageScene, makeNewCustomer } from "./detail-page-sample-data";

describe("getDetailPageScene", () => {
  it("opens on a price list with customers in the data state", () => {
    const scene = getDetailPageScene("data");

    expect(scene.priceList?.customers.length).toBeGreaterThan(10);
    expect(scene.isLoading).toBe(false);
    expect(scene.shouldSaveFail).toBe(false);
  });

  it("has no price list while loading, and none when it could not load", () => {
    expect(getDetailPageScene("loading")).toMatchObject({ priceList: null, isLoading: true });
    expect(getDetailPageScene("load-error")).toMatchObject({ priceList: null, isLoading: false });
  });

  it("has a price list with no customers", () => {
    expect(getDetailPageScene("no-customers").priceList?.customers).toEqual([]);
  });

  it("makes every save fail in the save error state only", () => {
    expect(getDetailPageScene("save-error").shouldSaveFail).toBe(true);
    expect(getDetailPageScene("worst-case").shouldSaveFail).toBe(false);
  });

  it("breaks the layout on purpose in the worst case: a long name, empty values and 1,000 customers", () => {
    const priceList = getDetailPageScene("worst-case").priceList;

    expect(priceList?.fields.name.length).toBeGreaterThan(100);
    expect(priceList?.fields.description).toBe("");
    expect(priceList?.customers).toHaveLength(1000);
    expect(priceList?.customers.some((customer) => customer.email === null)).toBe(true);
  });

  it("falls back to the data state for a state it does not know", () => {
    expect(getDetailPageScene("exploding").priceList?.fields.name).toBe("Standard wholesale");
  });
});

describe("makeNewCustomer", () => {
  it("numbers the new customer after the ones already on the list", () => {
    expect(makeNewCustomer(24)).toEqual({
      id: "new-customer-25",
      name: "New customer 25",
      email: "new.customer.25@example.com",
    });
  });
});
