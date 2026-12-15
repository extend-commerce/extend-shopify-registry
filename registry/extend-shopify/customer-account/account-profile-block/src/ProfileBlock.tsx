import "@shopify/ui-extensions/preact";
import { render } from "preact";

// The handle of your full-page extension, from its shopify.extension.toml. The page cannot be in this extension's toml.
const PAGE_HANDLE = "wishlist";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  return (
    <s-section heading={i18n.translate("heading")}>
      <s-stack gap="base">
        <s-text>{i18n.translate("body")}</s-text>
        <s-link href={`extension:${PAGE_HANDLE}/`}>{i18n.translate("open")}</s-link>
      </s-stack>
    </s-section>
  );
}
