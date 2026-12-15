import { render } from "preact";
import "@shopify/ui-extensions/preact";

export default async () => {
  render(<s-button>{shopify.i18n.translate("menuItem")}</s-button>, document.body);
};
