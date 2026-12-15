import { render } from "preact";
import { useState } from "preact/hooks";
import "@shopify/ui-extensions/preact";

const REPORT_URL = "https://app.example.com/problems";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const [status, setStatus] = useState("idle");

  async function submit() {
    setStatus("sending");
    try {
      const response = await fetch(REPORT_URL, { method: "POST", body: JSON.stringify({ orderId: shopify.orderId }) });
      if (!response.ok) {
        setStatus("failed");
        return;
      }
      shopify.toast.show(i18n.translate("sent"));
      shopify.close();
    } catch {
      setStatus("failed");
    }
  }

  return (
    <s-customer-account-action heading={i18n.translate("heading")}>
      <s-stack gap="base">
        <s-text>{i18n.translate("body")}</s-text>
        {status === "failed" ? <s-banner tone="critical">{i18n.translate("failed")}</s-banner> : null}
      </s-stack>
      <s-button variant="primary" slot="primary-action" loading={status === "sending"} onClick={submit}>
        {i18n.translate("submit")}
      </s-button>
      <s-button variant="secondary" slot="secondary-actions" onClick={() => shopify.close()}>
        {i18n.translate("cancel")}
      </s-button>
    </s-customer-account-action>
  );
}
