import { describe, expect, it } from "vitest";

import { getListTemplatesText, getTemplateText } from "./get-template";

const ORIGIN = "http://polish.test";

describe("get_template for the customer account order status block", () => {
  const text = getTemplateText("account-order-status-block", ORIGIN);

  it("is listed for customer accounts and for no other surface", () => {
    expect(getListTemplatesText(ORIGIN, "customer-account")).toContain("- Targets: customer-account.order-status.block.render");
    expect(getListTemplatesText(ORIGIN)).not.toContain("account-order-status-block");
    expect(getListTemplatesText(ORIGIN, "pos")).not.toContain("account-order-status-block");
  });

  it("gives the target, the files, the config snippet and the network_access capability with its reason", () => {
    expect(text).toContain("| `customer-account.order-status.block.render` | `~/extensions/account-order-status-block/src/OrderStatusBlock.tsx` |");
    expect(text).toContain("#### `~/extensions/account-order-status-block/locales/en.default.json`");
    expect(text).toContain("network_access = true");
    expect(text).toContain("- `network_access`: The block calls your app's server");
  });

  it("tells the app owner about the editor, the session token and protected customer data", () => {
    expect(text).toContain("checkout and accounts editor");
    expect(text).toContain("shopify.sessionToken.get()");
    expect(text).toContain("Protected customer data");
  });

  it("ends with validate for the target's exact name and both checks for customer accounts", () => {
    const nextSteps = text.slice(text.indexOf("## Next steps"));

    expect(nextSteps).toContain('`extensionTarget: "customer-account.order-status.block.render"`');
    expect(nextSteps).toContain('`check_design` with `surface: "customer-account"` and `target: "customer-account.order-status.block.render"`');
  });
});

describe("get_template for the customer account order action", () => {
  const text = getTemplateText("account-order-action", ORIGIN);

  it("gives both targets, each with its file, and the access scope", () => {
    expect(text).toContain("| `customer-account.order.action.menu-item.render` | `~/extensions/account-order-action/src/MenuItem.tsx` |");
    expect(text).toContain("| `customer-account.order.action.render` | `~/extensions/account-order-action/src/ActionModal.tsx` |");
    expect(text).toContain("Access scopes: `customer_read_orders`.");
  });

  it("validates and checks each target's file with its own target", () => {
    const nextSteps = text.slice(text.indexOf("## Next steps"));

    expect(nextSteps).toContain('`extensionTarget: "customer-account.order.action.menu-item.render"`');
    expect(nextSteps).toContain('`extensionTarget: "customer-account.order.action.render"`');
    expect(nextSteps).toContain('`check_design` with `surface: "customer-account"` and `target: "customer-account.order.action.render"`');
  });

  it("says why the modal reads the order with the Customer Account API", () => {
    expect(text).toContain("shopify.orderId");
    expect(text).toContain("shopify://customer-account/api/2026-10/graphql.json");
  });
});

describe("get_template for the customer account profile block", () => {
  const text = getTemplateText("account-profile-block", ORIGIN);

  it("needs no capability and no access scope", () => {
    expect(text).toContain("## Capabilities\n\nNone.");
    expect(text).not.toContain("Access scopes:");
  });

  it("names the target and the link to the full-page extension", () => {
    expect(text).toContain("| `customer-account.profile.block.render` | `~/extensions/account-profile-block/src/ProfileBlock.tsx` |");
    expect(text).toContain("extension:<handle>/");
  });
});
