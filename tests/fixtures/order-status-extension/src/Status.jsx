import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import "@shopify/ui-extensions/preact";

const CUSTOMER_ACCOUNT_API = "shopify://customer-account/api/2026-10/graphql.json";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const order = shopify.order.value;
  const [shipment, setShipment] = useState({ state: "loading" });

  useEffect(() => {
    let isCurrent = true;
    fetch(CUSTOMER_ACCOUNT_API, { method: "POST", body: JSON.stringify({ query: "query OrderShipment($id: ID!) { order(id: $id) { fulfillments { latestShipmentStatus } } }", variables: { id: order?.id } }) })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("The API answered with an error."))))
      .then((body) => {
        if (!isCurrent) return;
        if (body.errors) throw new Error("The API reported errors.");
        const status = body.data?.order?.fulfillments?.[0]?.latestShipmentStatus;
        setShipment(status ? { state: "ready", status } : { state: "empty" });
      })
      .catch(() => {
        if (isCurrent) setShipment({ state: "failed" });
      });
    return () => {
      isCurrent = false;
    };
  }, [order?.id]);

  if (!order || shipment.state === "empty") return null;
  if (shipment.state === "loading") return <s-skeleton-paragraph />;
  if (shipment.state === "failed") return <s-banner tone="warning">{i18n.translate("failed")}</s-banner>;
  return (
    <s-banner heading={i18n.translate("heading", { name: order.name })}>
      <s-text>{i18n.translate("status", { status: shipment.status })}</s-text>
    </s-banner>
  );
}
