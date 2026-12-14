import "@shopify/ui-extensions/preact";
import { render } from "preact";

export default async () => {
  render(<Extension />, document.body);
};

// A menu item holds one s-button and nothing else. Tapping it opens the modal and does no work of its own.
function Extension() {
  return <s-button onClick={() => shopify.action.presentModal()}>{shopify.i18n.translate("menu_item_label")}</s-button>;
}
