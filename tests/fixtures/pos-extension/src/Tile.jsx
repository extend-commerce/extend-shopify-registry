import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
// Allows the use of `shopify.cart.current.value` as a stateful subscription, as Shopify's scaffolds do.
import "@shopify/ui-extensions/preact";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const [itemCount, setItemCount] = useState(shopify.cart.current.value.lineItems.length);

  useEffect(() => shopify.cart.current.subscribe((cart) => setItemCount(cart.lineItems.length)), []);

  return (
    <s-tile
      heading={i18n.translate("tileHeading")}
      subheading={i18n.translate("itemCount", { count: itemCount })}
      itemCount={itemCount}
      onClick={() => shopify.action.presentModal()}
    />
  );
}
