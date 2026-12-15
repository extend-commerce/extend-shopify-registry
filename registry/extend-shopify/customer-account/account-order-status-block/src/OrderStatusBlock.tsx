import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

// Replace with your app's own URL. The server must answer with Access-Control-Allow-Origin: *.
const LOYALTY_URL = "https://app.example.com/order-loyalty";
const REQUEST_TIMEOUT_MS = 10_000;

type Loyalty = { pointsEarned: number; balance: number; tier: string | null };
type LoyaltyState = { status: "loading" } | { status: "error" } | { status: "ready"; loyalty: Loyalty };

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const orderId = shopify.order.value?.id;
  const [attempt, setAttempt] = useState(0);
  const state = useLoyalty(orderId, attempt);

  if (state.status === "loading") return <s-skeleton-paragraph />;
  if (state.status === "error") return <LoadError onRetry={() => setAttempt((count) => count + 1)} />;
  // An order that earned nothing has nothing to say, and an empty banner would still take up room on the page.
  if (state.loyalty.pointsEarned === 0) return null;
  return <Earned loyalty={state.loyalty} />;
}

// The order is empty on the first render, so nothing is asked until it is there. A late answer to an earlier ask is dropped.
function useLoyalty(orderId: string | undefined, attempt: number): LoyaltyState {
  const [state, setState] = useState<LoyaltyState>({ status: "loading" });

  useEffect(() => {
    if (orderId === undefined) return;
    let isCurrent = true;
    setState({ status: "loading" });
    withTimeout(requestLoyalty(orderId)).then(
      (loyalty) => {
        if (isCurrent) setState({ status: "ready", loyalty });
      },
      () => {
        if (isCurrent) setState({ status: "error" });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [orderId, attempt]);

  return state;
}

function Earned({ loyalty }: { loyalty: Loyalty }) {
  const { i18n } = shopify;
  return (
    <s-banner heading={i18n.translate("earned_heading", { count: loyalty.pointsEarned, points: i18n.formatNumber(loyalty.pointsEarned) })}>
      <s-stack gap="small">
        <s-text>{i18n.translate("balance", { count: loyalty.balance, points: i18n.formatNumber(loyalty.balance) })}</s-text>
        {loyalty.tier === null ? null : <s-text>{i18n.translate("tier", { tier: loyalty.tier })}</s-text>}
      </s-stack>
    </s-banner>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { i18n } = shopify;
  return (
    <s-banner tone="warning" heading={i18n.translate("error_heading")}>
      <s-stack gap="small">
        <s-text>{i18n.translate("error_body")}</s-text>
        <s-button onClick={onRetry}>{i18n.translate("try_again")}</s-button>
      </s-stack>
    </s-banner>
  );
}

// A request that hangs would leave the customer on the skeleton, so give up after REQUEST_TIMEOUT_MS. The request itself cannot be cancelled.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The request timed out")), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function requestLoyalty(orderId: string): Promise<Loyalty> {
  // The server checks the token's customer against the order. Never trust an order id on its own.
  const token = await shopify.sessionToken.get();
  const response = await fetch(LOYALTY_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  });
  if (!response.ok) throw new Error(`The app answered with status ${response.status}`);
  const loyalty = readLoyalty(await response.json());
  if (loyalty === null) throw new Error("The app's answer was not in the expected shape");
  return loyalty;
}

function readLoyalty(body: unknown): Loyalty | null {
  if (!isRecord(body)) return null;
  const { pointsEarned, balance, tier } = body;
  if (!isWholeNumber(pointsEarned) || !isWholeNumber(balance)) return null;
  if (tier !== null && tier !== undefined && typeof tier !== "string") return null;
  return { pointsEarned, balance, tier: tier ?? null };
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
