import "@shopify/ui-extensions/preact";
import { render } from "preact";

// The root is one button. It has no href, so Shopify opens the modal of customer-account.order.action.render.
export default async () => {
  render(<s-button>{shopify.i18n.translate("menu_item")}</s-button>, document.body);
};
