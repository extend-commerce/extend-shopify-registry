import type { Cart, LineItem } from "@shopify/ui-extensions/point-of-sale";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DetailScreenChrome, HomeGridChrome, ModalSheetChrome, PostPurchaseScreenChrome } from "./host-chromes";

const noMount = () => {};

function createCartLine(quantity: number): LineItem {
  return { uuid: `line-${quantity}`, quantity, discounts: [], taxable: false, taxLines: [], properties: {}, isGiftCard: false };
}

describe("the home grid chrome", () => {
  it("draws the navigation rail, the search field with a scan icon, page dots and the cart on an iPad", () => {
    const markup = renderToStaticMarkup(<HomeGridChrome device="ipad" cart={null} tileMountRef={noMount} />);
    expect(markup).toContain('class="rail"');
    expect(markup).toContain('type="search"');
    expect(markup).toContain('type="barcode"');
    expect(markup.match(/class="page-dot"/g)).toHaveLength(3);
    expect(markup.match(/class="page-dot" data-current/g)).toHaveLength(1);
    for (const text of ["New order", "Add customer", "Checkout"]) expect(markup).toContain(text);
  });

  it("shows no cart total until the cart is known, then the cart's own total, item count and customer", () => {
    const cart: Cart = { subtotal: "160.00", taxTotal: "0.00", grandTotal: "144.00", currency: "USD", cartDiscounts: [], lineItems: [createCartLine(2), createCartLine(1)], properties: {}, customer: { id: 1 } };

    expect(renderToStaticMarkup(<HomeGridChrome device="ipad" cart={null} tileMountRef={noMount} />)).not.toContain("$");
    const markup = renderToStaticMarkup(<HomeGridChrome device="ipad" cart={cart} tileMountRef={noMount} />);
    for (const text of ["$144.00", "3 items", "Customer added"]) expect(markup).toContain(text);
  });

  it("marks the home rail item as the active one, with its filled icon", () => {
    const markup = renderToStaticMarkup(<HomeGridChrome device="ipad" cart={null} tileMountRef={noMount} />);
    expect(markup).toMatch(/data-active=""[^>]*><s-icon type="home-filled"/);
  });

  it("gives the extension's tile a mount and takes one native tile's place", () => {
    const withTile = renderToStaticMarkup(<HomeGridChrome device="ipad" cart={null} tileMountRef={noMount} />);
    const withoutTile = renderToStaticMarkup(<HomeGridChrome device="ipad" cart={null} tileMountRef={null} />);
    expect(withTile).toContain('data-testid="pos-tile-mount"');
    expect(withoutTile).not.toContain('data-testid="pos-tile-mount"');
    expect((withoutTile.match(/native-tile native/g) ?? []).length - (withTile.match(/native-tile native/g) ?? []).length).toBe(1);
  });

  it("carries the device, so the styles can lay out an iPhone differently", () => {
    expect(renderToStaticMarkup(<HomeGridChrome device="iphone" cart={null} tileMountRef={noMount} />)).toContain('class="home" data-device="iphone"');
  });
});

describe("the detail screen chrome", () => {
  it("draws a close control, native action rows and the mounts it is given", () => {
    const markup = renderToStaticMarkup(<DetailScreenChrome device="ipad" blockMountRef={noMount} menuItemMountRef={noMount} />);
    expect(markup).toContain('type="x"');
    expect(markup).toContain('data-testid="pos-block-mount"');
    expect(markup).toContain('data-testid="pos-menu-item-mount"');
    expect(markup.match(/class="action-row"/g)).toHaveLength(2);
    expect(markup).toContain("detail-scrim");
  });

  it("leaves out the mounts it is not given", () => {
    const markup = renderToStaticMarkup(<DetailScreenChrome device="ipad" blockMountRef={null} menuItemMountRef={null} />);
    expect(markup).not.toContain("pos-block-mount");
    expect(markup).not.toContain("pos-menu-item-mount");
  });
});

describe("the post-purchase screen chrome", () => {
  it("fills the display with a close row, two columns and a native Done button at the bottom", () => {
    const markup = renderToStaticMarkup(<PostPurchaseScreenChrome device="ipad" blockMountRef={noMount} menuItemMountRef={noMount} />);
    expect(markup).toContain('class="post-screen"');
    expect(markup).toContain('type="x"');
    expect(markup).toContain('class="done-button">Done');
    expect(markup).not.toContain("detail-scrim");
  });
});

describe("the modal sheet chrome", () => {
  it("is a layer for the sheet that carries the device", () => {
    const markup = renderToStaticMarkup(<ModalSheetChrome device="iphone" mountRef={noMount} onClose={noMount} />);
    expect(markup).toContain('data-device="iphone"');
    expect(markup).toContain('data-testid="pos-modal-sheet"');
  });
});
