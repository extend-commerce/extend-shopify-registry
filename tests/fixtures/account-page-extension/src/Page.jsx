import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import "@shopify/ui-extensions/preact";

const WISHLIST_URL = "https://app.example.com/wishlist";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    fetch(WISHLIST_URL)
      .then((response) => response.json())
      .then((body) => {
        setItems(body.items);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
  }, []);

  return (
    <s-page heading={i18n.translate("heading")} subheading={i18n.translate("subheading")}>
      <s-button slot="primary-action" onClick={() => shopify.toast.show(i18n.translate("shared"))}>
        {i18n.translate("share")}
      </s-button>
      <s-section>
        {status === "loading" ? <s-spinner accessibilityLabel={i18n.translate("loading")} /> : null}
        {status === "failed" ? <s-banner tone="critical">{i18n.translate("failed")}</s-banner> : null}
        {items?.length === 0 ? <s-text>{i18n.translate("empty")}</s-text> : null}
        {items?.length ? (
          <s-stack gap="small">
            {items.map((item) => (
              <s-text key={item.id}>{item.title}</s-text>
            ))}
          </s-stack>
        ) : null}
      </s-section>
    </s-page>
  );
}
