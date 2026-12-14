import { render } from "preact";
import "@shopify/ui-extensions/preact";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  return (
    <s-section heading={i18n.translate("heading")}>
      <s-stack gap="base">
        <s-text>{i18n.translate("body")}</s-text>
        <s-button href="extension:wishlist/">{i18n.translate("open")}</s-button>
      </s-stack>
    </s-section>
  );
}
