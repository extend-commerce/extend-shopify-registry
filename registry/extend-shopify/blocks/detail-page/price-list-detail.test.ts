import { describe, expect, it } from "vitest";

import {
  describeAdjustment,
  formatCount,
  formatCustomerCount,
  formatDate,
  getInitials,
  validatePriceListFields,
  type PriceListFields,
} from "./price-list-detail";

const VALID: PriceListFields = {
  name: "Standard wholesale",
  description: "",
  currency: "USD",
  percentOff: "15",
  minimumOrder: "",
  isCompareAtPriceHidden: false,
};

describe("validatePriceListFields", () => {
  it("accepts a price list with a name, a percent and no minimum order", () => {
    expect(validatePriceListFields(VALID)).toEqual({});
  });

  it("asks for a name when it is empty or only spaces", () => {
    expect(validatePriceListFields({ ...VALID, name: "   " }).name).toBe("Enter a price list name");
  });

  it.each(["", "abc", "-1", "101"])("rejects %j as a percent", (percentOff) => {
    expect(validatePriceListFields({ ...VALID, percentOff }).percentOff).toBe("Enter a percent from 0 to 100");
  });

  it("accepts the ends of the percent range", () => {
    expect(validatePriceListFields({ ...VALID, percentOff: "0" })).toEqual({});
    expect(validatePriceListFields({ ...VALID, percentOff: "100" })).toEqual({});
  });

  it("rejects a negative minimum order and accepts an amount", () => {
    expect(validatePriceListFields({ ...VALID, minimumOrder: "-5" }).minimumOrder).toBe("Enter an amount of 0 or more");
    expect(validatePriceListFields({ ...VALID, minimumOrder: "250.00" })).toEqual({});
  });
});

describe("formatters", () => {
  it("writes dates as Dec 8, 2026 and a missing date as Not set", () => {
    expect(formatDate("2026-12-08")).toBe("Dec 8, 2026");
    expect(formatDate(null)).toBe("Not set");
  });

  it("separates thousands in a count", () => {
    expect(formatCount(1000)).toBe("1,000");
  });

  it("counts customers, with one in the singular and thousands separated", () => {
    expect(formatCustomerCount(1)).toBe("1 customer");
    expect(formatCustomerCount(1234)).toBe("1,234 customers");
  });

  it("takes the initials of the first two words of a name", () => {
    expect(getInitials("Amelia Stone")).toBe("AS");
    expect(getInitials("  noah  ")).toBe("N");
    expect(getInitials("Mary Jane Watson")).toBe("MJ");
  });

  it("describes the adjustment, or says it is not set when the percent is not valid", () => {
    expect(describeAdjustment("15")).toBe("15% off standard prices");
    expect(describeAdjustment("")).toBe("Not set");
  });
});
