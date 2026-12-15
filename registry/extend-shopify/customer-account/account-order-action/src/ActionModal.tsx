import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

const CUSTOMER_ACCOUNT_API_URL = "shopify://customer-account/api/2026-10/graphql.json";
// Replace with your app's own URL. The server must answer with Access-Control-Allow-Origin: *.
const INVOICE_URL = "https://app.example.com/invoice-requests";
const REQUEST_TIMEOUT_MS = 10_000;

// Needs the customer_read_orders access scope.
const ORDER_QUERY = `#graphql
  query InvoiceOrder($orderId: ID!) {
    order(id: $orderId) {
      name
      processedAt
      totalPrice {
        amount
        currencyCode
      }
    }
  }
`;

type OrderSummary = { name: string; processedAt: Date; amount: number; currencyCode: string };
// The summary only shows what the invoice is for. When it cannot load, the customer can still ask for the invoice.
type SummaryState = { status: "loading" } | { status: "unavailable" } | { status: "ready"; order: OrderSummary };
type SendStatus = "idle" | "sending" | "failed";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const orderId = shopify.orderId;
  const summary = useOrderSummary(orderId);
  const [sendStatus, setSendStatus] = useState<SendStatus>("idle");
  // Two presses in the same moment both see the state from before the first one, so the guard is a ref.
  const isSending = useRef(false);
  // One key for this modal, so asking again after an answer that never came cannot send a second email.
  const [requestKey] = useState(() => crypto.randomUUID());

  async function send() {
    if (isSending.current) return;
    isSending.current = true;
    setSendStatus("sending");
    try {
      await withTimeout(requestInvoice(orderId, requestKey));
      shopify.toast.show(i18n.translate("toast_requested"));
      shopify.close();
    } catch {
      // The request may have reached the server before it failed, so the message says it did not finish.
      setSendStatus("failed");
    } finally {
      isSending.current = false;
    }
  }

  return (
    <s-customer-account-action heading={i18n.translate("heading")}>
      <s-stack gap="base">
        <s-text>{i18n.translate("body")}</s-text>
        <Summary state={summary} />
        {sendStatus === "failed" ? (
          <s-banner tone="critical" heading={i18n.translate("failed_heading")}>
            <s-text>{i18n.translate("failed_body")}</s-text>
          </s-banner>
        ) : null}
      </s-stack>
      <s-button slot="primary-action" loading={sendStatus === "sending"} onClick={send}>
        {i18n.translate("send")}
      </s-button>
      <s-button slot="secondary-actions" onClick={() => shopify.close()}>
        {i18n.translate("cancel")}
      </s-button>
    </s-customer-account-action>
  );
}

function Summary({ state }: { state: SummaryState }) {
  const { i18n } = shopify;
  if (state.status === "loading") return <s-skeleton-paragraph />;
  if (state.status === "unavailable") return null;
  const { name, processedAt, amount, currencyCode } = state.order;
  return (
    <s-text>
      {i18n.translate("summary", {
        name,
        date: i18n.formatDate(processedAt, { dateStyle: "medium" }),
        total: i18n.formatCurrency(amount, { currency: currencyCode }),
      })}
    </s-text>
  );
}

function useOrderSummary(orderId: string): SummaryState {
  const [state, setState] = useState<SummaryState>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;
    withTimeout(requestOrder(orderId)).then(
      (order) => {
        if (isCurrent) setState({ status: "ready", order });
      },
      () => {
        if (isCurrent) setState({ status: "unavailable" });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [orderId]);

  return state;
}

// A request that hangs would leave the customer waiting, so give up after REQUEST_TIMEOUT_MS. The request itself cannot be cancelled.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The request timed out")), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function requestOrder(orderId: string): Promise<OrderSummary> {
  const response = await fetch(CUSTOMER_ACCOUNT_API_URL, {
    method: "POST",
    body: JSON.stringify({ query: ORDER_QUERY, variables: { orderId } }),
  });
  const body: unknown = await response.json();
  if (!isRecord(body)) throw new Error("The answer is not a GraphQL response");
  if (Array.isArray(body.errors) && body.errors.length > 0) throw new Error("The Customer Account API reported errors");
  const order = isRecord(body.data) ? readOrder(body.data.order) : null;
  if (order === null) throw new Error("The order was not in the answer");
  return order;
}

function readOrder(value: unknown): OrderSummary | null {
  if (!isRecord(value) || typeof value.name !== "string" || typeof value.processedAt !== "string") return null;
  const price = value.totalPrice;
  if (!isRecord(price) || typeof price.amount !== "string" || typeof price.currencyCode !== "string") return null;
  const processedAt = new Date(value.processedAt);
  const amount = Number(price.amount);
  if (Number.isNaN(processedAt.getTime()) || Number.isNaN(amount)) return null;
  return { name: value.name, processedAt, amount, currencyCode: price.currencyCode };
}

async function requestInvoice(orderId: string, requestKey: string): Promise<void> {
  // The server checks the token's customer against the order. Never trust an order id on its own.
  const token = await shopify.sessionToken.get();
  const response = await fetch(INVOICE_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, requestKey }),
  });
  if (!response.ok) throw new Error(`The app answered with status ${response.status}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
