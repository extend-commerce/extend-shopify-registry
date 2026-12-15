import { render } from "preact";
import "@shopify/ui-extensions/preact";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const order = shopify.order.value;
  if (!order) return <s-spinner accessibilityLabel={i18n.translate("loading")} />;
  return (
    <s-page heading={i18n.translate("heading", { name: order.name })}>
      <s-button slot="breadcrumb-actions" onClick={() => navigation.navigate("shopify:customer-account/orders")}>
        {i18n.translate("back")}
      </s-button>
      <s-section heading={i18n.translate("lines")}>
        <s-stack gap="small">
          {shopify.lines.value.map((line) => (
            <s-text key={line.id}>{`${line.quantity} x ${line.merchandise.title}`}</s-text>
          ))}
        </s-stack>
      </s-section>
    </s-page>
  );
}
