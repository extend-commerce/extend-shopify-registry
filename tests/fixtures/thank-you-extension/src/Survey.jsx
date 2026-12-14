import { render } from "preact";
import { useState } from "preact/hooks";
import "@shopify/ui-extensions/preact";

const SURVEY_URL = "https://app.example.com/survey";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const [status, setStatus] = useState("idle");
  const confirmation = shopify.orderConfirmation.value;

  async function send() {
    setStatus("sending");
    try {
      const token = await shopify.sessionToken.get();
      const response = await fetch(SURVEY_URL, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ orderId: confirmation.order.id, score: 5 }) });
      setStatus(response.ok ? "sent" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") return <s-banner tone="success">{i18n.translate("thanks")}</s-banner>;
  return (
    <s-stack gap="base">
      <s-heading>{i18n.translate("heading", { number: confirmation.number })}</s-heading>
      <s-text>{i18n.translate("lineCount", { count: shopify.lines.value.length })}</s-text>
      {status === "failed" ? <s-banner tone="critical">{i18n.translate("failed")}</s-banner> : null}
      <s-button variant="secondary" loading={status === "sending"} onClick={send}>
        {i18n.translate("send")}
      </s-button>
    </s-stack>
  );
}
