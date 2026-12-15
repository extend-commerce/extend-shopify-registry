import { describe, expect, it } from "vitest";

import { formatMoney } from "./format-money";

describe("writing a price", () => {
  it("writes dollars with cents and a currency symbol", () => {
    expect(formatMoney({ amount: 116, currencyCode: "USD" })).toBe("$116.00");
  });

  it("follows the currency it is given", () => {
    expect(formatMoney({ amount: 9.5, currencyCode: "EUR" })).toBe("€9.50");
  });
});
