import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

const DIRECT_API_URL = "shopify:admin/api/graphql.json";
const REQUEST_TIMEOUT_MS = 10_000;
const REDEEM_POINTS = 500;
const LOYALTY_NAMESPACE = "loyalty";
const POINTS_KEY = "points";
const TIER_KEY = "tier";
const CONFIRM_MODAL_ID = "redeem-confirm";

// Needs the read_customers access scope.
const BALANCE_QUERY = `#graphql
  query LoyaltyBalance($id: ID!) {
    customer(id: $id) {
      displayName
      points: metafield(namespace: "${LOYALTY_NAMESPACE}", key: "${POINTS_KEY}") {
        value
        compareDigest
      }
      tier: metafield(namespace: "${LOYALTY_NAMESPACE}", key: "${TIER_KEY}") {
        value
      }
    }
  }
`;

// Needs the write_customers access scope.
const REDEEM_MUTATION = `#graphql
  mutation RedeemLoyaltyPoints($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
        value
        compareDigest
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

type Balance = { name: string; tier: string | null; points: number; pointsDigest: string };
type BalanceState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "empty"; name: string }
  | { status: "ready"; balance: Balance };
type RedeemStatus = "idle" | "working" | "failed";
type StatusIcon = "clock" | "info" | "alert-circle";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const customerId = shopify.customer.id;
  const [state, setState] = useState<BalanceState>({ status: "loading" });
  const [redeemStatus, setRedeemStatus] = useState<RedeemStatus>("idle");
  const [loadCount, setLoadCount] = useState(0);

  // Loads again when staff tap Try again or a redeem fails. A late answer to an earlier load is dropped.
  useEffect(() => {
    let isCurrent = true;
    setState({ status: "loading" });
    loadBalance(customerId).then(
      (loaded) => {
        if (isCurrent) setState(loaded);
      },
      () => {
        if (isCurrent) setState({ status: "error" });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [customerId, loadCount]);

  async function redeem(balance: Balance) {
    setRedeemStatus("working");
    try {
      const updated = await redeemPoints(customerId, balance);
      setState({ status: "ready", balance: updated });
      setRedeemStatus("idle");
      shopify.toast.show(i18n.translate("toast_redeemed", { amount: describePoints(REDEEM_POINTS), name: balance.name }));
    } catch {
      // The request may have reached Shopify before it failed, so show the balance as it stands now.
      setRedeemStatus("failed");
      setLoadCount((count) => count + 1);
    }
  }

  return (
    <s-pos-block heading={i18n.translate("block_heading")}>
      {state.status === "ready" ? (
        <s-button
          slot="secondary-actions"
          command="--show"
          commandFor={CONFIRM_MODAL_ID}
          disabled={redeemStatus === "working" || !canRedeem(state.balance)}
        >
          {i18n.translate("redeem_action")}
        </s-button>
      ) : null}
      {state.status === "loading" ? <StatusSection icon="clock" message={i18n.translate("loading")} /> : null}
      {state.status === "empty" ? <StatusSection icon="info" message={i18n.translate("empty", { name: state.name })} /> : null}
      {state.status === "error" ? <ErrorStatus onRetry={() => setLoadCount((count) => count + 1)} /> : null}
      {state.status === "ready" ? <BalanceDetails balance={state.balance} redeemStatus={redeemStatus} onRedeem={() => redeem(state.balance)} /> : null}
    </s-pos-block>
  );
}

// A block allows no spinner, banner or empty state, so a status is an icon beside plain text. Keep the text short:
// an inline stack wraps, and a long line drops below its icon.
function IconText({ icon, message, tone }: { icon: StatusIcon; message: string; tone?: "critical" }) {
  return (
    <s-stack direction="inline" alignItems="center" gap="small">
      <s-icon type={icon} tone={tone} />
      <s-text>{message}</s-text>
    </s-stack>
  );
}

function StatusSection({ icon, message }: { icon: StatusIcon; message: string }) {
  return (
    <s-section>
      <IconText icon={icon} message={message} />
    </s-section>
  );
}

function ErrorStatus({ onRetry }: { onRetry: () => void }) {
  const { i18n } = shopify;
  return (
    <s-section>
      <s-stack gap="small">
        <IconText icon="alert-circle" tone="critical" message={i18n.translate("error_heading")} />
        <s-text>{i18n.translate("error_body")}</s-text>
        <s-button onClick={onRetry}>{i18n.translate("try_again")}</s-button>
      </s-stack>
    </s-section>
  );
}

function BalanceDetails({ balance, redeemStatus, onRedeem }: { balance: Balance; redeemStatus: RedeemStatus; onRedeem: () => void }) {
  const { i18n } = shopify;
  const amount = describePoints(REDEEM_POINTS);
  return (
    <>
      <s-section>
        <s-stack gap="small">
          <s-stack direction="inline" justifyContent="space-between" alignItems="center">
            <s-text>{i18n.translate("tier_label")}</s-text>
            {balance.tier ? <s-badge tone="info">{balance.tier}</s-badge> : <s-text>{i18n.translate("tier_none")}</s-text>}
          </s-stack>
          <s-stack direction="inline" justifyContent="space-between" alignItems="center">
            <s-text>{i18n.translate("points_label")}</s-text>
            <s-text type="strong">{i18n.formatNumber(balance.points)}</s-text>
          </s-stack>
          {canRedeem(balance) ? null : <s-text>{i18n.translate("points_below_minimum", { amount })}</s-text>}
          {redeemStatus === "working" ? <IconText icon="clock" message={i18n.translate("redeeming", { amount })} /> : null}
          {redeemStatus === "failed" ? (
            <>
              <IconText icon="alert-circle" tone="critical" message={i18n.translate("redeem_failed_heading")} />
              <s-text>{i18n.translate("redeem_failed_body")}</s-text>
            </>
          ) : null}
        </s-stack>
      </s-section>
      <s-modal id={CONFIRM_MODAL_ID} heading={i18n.translate("confirm_heading", { amount })}>
        <s-text>
          {i18n.translate("confirm_body", { amount, name: balance.name, balance: describePoints(balance.points) })}
        </s-text>
        <s-button slot="primary-action" command="--hide" commandFor={CONFIRM_MODAL_ID} onClick={onRedeem}>
          {i18n.translate("confirm_button", { amount })}
        </s-button>
        <s-button slot="secondary-actions" command="--hide" commandFor={CONFIRM_MODAL_ID}>
          {i18n.translate("cancel_button")}
        </s-button>
      </s-modal>
    </>
  );
}

function canRedeem(balance: Balance): boolean {
  return balance.points >= REDEEM_POINTS;
}

// One plural key holds the unit, so every sentence that names an amount reads right for one point and for many.
function describePoints(points: number): string {
  const { i18n } = shopify;
  return i18n.translate("points_amount", { count: points, points: i18n.formatNumber(points) });
}

async function loadBalance(customerId: number): Promise<BalanceState> {
  const data = await requestGraphql(BALANCE_QUERY, { id: toCustomerGid(customerId) });
  const customer = isRecord(data) ? data.customer : null;
  if (!isRecord(customer) || typeof customer.displayName !== "string") throw new Error("The customer was not in the answer");
  const name = customer.displayName;
  const points = readMetafield(customer.points);
  if (points === null) return { status: "empty", name };
  const tier = readMetafield(customer.tier);
  return {
    status: "ready",
    balance: { name, tier: tier?.value ?? null, points: parsePoints(points.value), pointsDigest: readDigest(points) },
  };
}

async function redeemPoints(customerId: number, balance: Balance): Promise<Balance> {
  const metafield = {
    ownerId: toCustomerGid(customerId),
    namespace: LOYALTY_NAMESPACE,
    key: POINTS_KEY,
    type: "number_integer",
    value: String(balance.points - REDEEM_POINTS),
    // Shopify refuses the change when the balance moved since it was read, for example after a redeem on another device.
    compareDigest: balance.pointsDigest,
  };
  const data = await requestGraphql(REDEEM_MUTATION, { metafields: [metafield] });
  const result = isRecord(data) ? data.metafieldsSet : null;
  if (!isRecord(result)) throw new Error("The answer has no metafieldsSet");
  if (Array.isArray(result.userErrors) && result.userErrors.length > 0) throw new Error(describeErrors(result.userErrors));
  const updated = Array.isArray(result.metafields) ? readMetafield(result.metafields[0]) : null;
  if (updated === null) throw new Error("The answer has no updated balance");
  return { ...balance, points: parsePoints(updated.value), pointsDigest: readDigest(updated) };
}

// A request that hangs would leave staff on the loading line, so give up after REQUEST_TIMEOUT_MS.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The request timed out")), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function requestGraphql(query: string, variables: Record<string, unknown>): Promise<unknown> {
  return withTimeout(sendGraphql(query, variables));
}

async function sendGraphql(query: string, variables: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(DIRECT_API_URL, { method: "POST", body: JSON.stringify({ query, variables }) });
  const body: unknown = await response.json();
  if (!isRecord(body)) throw new Error("The answer is not a GraphQL response");
  if (Array.isArray(body.errors) && body.errors.length > 0) throw new Error(describeErrors(body.errors));
  if (!response.ok) throw new Error(`The request failed with status ${response.status}`);
  return body.data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function describeErrors(errors: unknown[]): string {
  return errors.map((error) => (isRecord(error) && typeof error.message === "string" ? error.message : "Unknown error")).join(", ");
}

function readMetafield(value: unknown): { value: string; compareDigest: unknown } | null {
  if (!isRecord(value) || typeof value.value !== "string") return null;
  return { value: value.value, compareDigest: value.compareDigest };
}

function readDigest(metafield: { compareDigest: unknown }): string {
  if (typeof metafield.compareDigest !== "string") throw new Error("The balance has no digest to compare against");
  return metafield.compareDigest;
}

function parsePoints(value: string): number {
  const points = Number(value);
  if (!Number.isSafeInteger(points) || points < 0) throw new Error(`The balance is not a whole number: ${value}`);
  return points;
}

function toCustomerGid(customerId: number): string {
  return `gid://shopify/Customer/${customerId}`;
}
