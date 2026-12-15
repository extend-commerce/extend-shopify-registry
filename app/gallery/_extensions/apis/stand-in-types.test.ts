import type { CheckoutApi, NoteChange, StandardApi } from "@shopify/ui-extensions/checkout";
import type { OrderApi } from "@shopify/ui-extensions/customer-account";
import { describe, expect, expectTypeOf, it } from "vitest";

import type { AccountShopify } from "./account-stand-in";
import type { CheckoutShopify, ThankYouShopify } from "./checkout-stand-in";

// These checks run in `tsc --noEmit`. A stand-in member that is misspelt, or typed differently from the package, fails there.
describe("the stand-ins are typed against the package", () => {
  it("takes every member's type from the package types", () => {
    expectTypeOf<CheckoutShopify["applyNoteChange"]>().toEqualTypeOf<CheckoutApi["applyNoteChange"]>();
    expectTypeOf<CheckoutShopify["applyNoteChange"]>().parameter(0).toEqualTypeOf<NoteChange>();
    expectTypeOf<CheckoutShopify["instructions"]>().toEqualTypeOf<StandardApi["instructions"]>();
    expectTypeOf<ThankYouShopify["orderConfirmation"]["value"]["order"]["id"]>().toEqualTypeOf<string>();
    expectTypeOf<AccountShopify["orderId"]>().toEqualTypeOf<OrderApi["orderId"] | undefined>();
  });

  it("rejects a member name the package does not have", () => {
    const readMember = (shopify: CheckoutShopify) => {
      // @ts-expect-error The probe is the point: a misspelt member must fail the type-check.
      return shopify.applyNoteChang;
    };
    expect(readMember).toBeTypeOf("function");
  });

  it("gives the thank-you page no write methods", () => {
    expectTypeOf<ThankYouShopify>().not.toHaveProperty("applyNoteChange");
    expectTypeOf<CheckoutShopify>().toHaveProperty("applyCartLinesChange");
  });
});
