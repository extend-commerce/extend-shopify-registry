import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

const MINIMUM_SUBTOTAL = 50;

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const [cart, setCart] = useState(shopify.cart.current.value);

  // Subscribing keeps the tile in step with the cart, so staff see it respond at once.
  useEffect(() => shopify.cart.current.subscribe(setCart), []);

  const subtotal = Number(cart.subtotal);
  const shortfall = MINIMUM_SUBTOTAL - subtotal;
  const discountTitle = i18n.translate("discount_title");
  const isApplied = cart.cartDiscounts.some((discount) => discount.discountDescription === discountTitle);
  const isDisabled = isApplied || shortfall > 0;
  const eligibleCount = cart.lineItems.filter((lineItem) => lineItem.discounts.length === 0).length;

  return (
    <s-tile
      heading={i18n.translate("tile_heading")}
      subheading={describeStatus({ isApplied, shortfall, subtotal })}
      itemCount={isDisabled ? undefined : eligibleCount}
      disabled={isDisabled}
      onClick={() => shopify.action.presentModal()}
    />
  );
}

// A disabled tile says why in its subheading, so staff are never left guessing.
function describeStatus({ isApplied, shortfall, subtotal }: { isApplied: boolean; shortfall: number; subtotal: number }) {
  const { i18n } = shopify;
  if (isApplied) return i18n.translate("tile_subheading_applied");
  if (shortfall > 0) return i18n.translate("tile_subheading_short", { amount: i18n.formatCurrency(shortfall) });
  return i18n.translate("tile_subheading_ready", { subtotal: i18n.formatCurrency(subtotal) });
}
