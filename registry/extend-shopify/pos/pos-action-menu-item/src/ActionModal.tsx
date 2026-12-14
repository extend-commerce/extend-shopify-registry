import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

const DIRECT_API_URL = "shopify:admin/api/graphql.json";
const REQUEST_TIMEOUT_MS = 10_000;
const TIERS = ["bronze", "silver", "gold", "platinum"] as const;
// The tier lives in a customer metafield. Change these to the metafield your shop already uses.
const TIER_METAFIELD = { namespace: "custom", key: "loyalty_tier", type: "single_line_text_field" };

// Direct API access needs the read_customers and write_customers access scopes in the app's TOML file.
const LOYALTY_TIER_QUERY = `#graphql
  query LoyaltyTier($id: ID!, $namespace: String!, $key: String!) {
    customer(id: $id) {
      displayName
      metafield(namespace: $namespace, key: $key) {
        value
      }
    }
  }
`;

const SET_LOYALTY_TIER_MUTATION = `#graphql
  mutation SetLoyaltyTier($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
        value
      }
      userErrors {
        field
        message
      }
    }
  }
`;

type Customer = { name: string; tier: string | null };
type LoadState = { status: "loading" } | { status: "failed"; reason: string } | { status: "ready"; customer: Customer };

// Its message is safe to show staff. Any other error is a broken connection or an unexpected answer.
class AdminRequestError extends Error {}

export default async () => {
  render(<Extension />, document.body);
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readField(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined;
}

function isKnownTier(value: string): value is (typeof TIERS)[number] {
  return TIERS.some((tier) => tier === value);
}

function toCustomerGid(customerId: number): string {
  return `gid://shopify/Customer/${customerId}`;
}

// GraphQL reports a failed request in `errors`, and a refused change in `userErrors`. Both carry messages.
function joinMessages(entries: unknown): string | null {
  if (!Array.isArray(entries) || entries.length === 0) return null;
  const messages = entries.map((entry) => readField(entry, "message")).filter((message): message is string => typeof message === "string");
  return messages.join(" ") || shopify.i18n.translate("reason_unexpected");
}

// A request that hangs would leave staff on a spinner, so give up after REQUEST_TIMEOUT_MS.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new AdminRequestError(shopify.i18n.translate("reason_timeout"))), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function requestAdmin(query: string, variables: Record<string, unknown>): Promise<unknown> {
  return withTimeout(sendToAdmin(query, variables));
}

async function sendToAdmin(query: string, variables: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(DIRECT_API_URL, { method: "POST", body: JSON.stringify({ query, variables }) });
  const payload: unknown = await response.json();
  const errorMessages = joinMessages(readField(payload, "errors"));
  if (errorMessages !== null) throw new AdminRequestError(errorMessages);
  if (!response.ok) throw new AdminRequestError(shopify.i18n.translate("reason_server"));
  return readField(payload, "data");
}

function readCustomer(data: unknown): Customer {
  const customer = readField(data, "customer");
  if (customer === null) throw new AdminRequestError(shopify.i18n.translate("reason_no_customer"));
  const name = readField(customer, "displayName");
  if (typeof name !== "string") throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  const tier = readField(readField(customer, "metafield"), "value");
  return { name, tier: typeof tier === "string" ? tier : null };
}

async function loadCustomer(customerId: number): Promise<Customer> {
  const data = await requestAdmin(LOYALTY_TIER_QUERY, { id: toCustomerGid(customerId), namespace: TIER_METAFIELD.namespace, key: TIER_METAFIELD.key });
  return readCustomer(data);
}

async function saveTier(customerId: number, tier: string): Promise<void> {
  const data = await requestAdmin(SET_LOYALTY_TIER_MUTATION, { metafields: [{ ownerId: toCustomerGid(customerId), ...TIER_METAFIELD, value: tier }] });
  const userErrors = readField(readField(data, "metafieldsSet"), "userErrors");
  if (!Array.isArray(userErrors)) throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  const refusal = joinMessages(userErrors);
  if (refusal !== null) throw new AdminRequestError(refusal);
}

function describeFailure(error: unknown): string {
  const { i18n } = shopify;
  if (error instanceof AdminRequestError) return error.message;
  // fetch rejects with a TypeError when the request never reached Shopify.
  return i18n.translate(error instanceof TypeError ? "reason_connection" : "reason_unexpected");
}

function describeTier(tier: string): string {
  return isKnownTier(tier) ? shopify.i18n.translate(`tier_${tier}`) : tier;
}

function describeCurrentTier(customer: Customer): string {
  const { i18n } = shopify;
  if (customer.tier === null) return i18n.translate("no_tier", { name: customer.name });
  return i18n.translate("current_tier", { name: customer.name, tier: describeTier(customer.tier) });
}

function useIsConnected(): boolean {
  const [isConnected, setIsConnected] = useState(shopify.connectivity.current.value.internetConnected === "Connected");
  useEffect(() => shopify.connectivity.current.subscribe((state) => setIsConnected(state.internetConnected === "Connected")), []);
  return isConnected;
}

// Loads again when the connection comes back, or when `attempt` changes because staff tapped Try again.
function useLoadState(customerId: number, isConnected: boolean, attempt: number): LoadState {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (!isConnected) return undefined;
    let isCancelled = false;
    setLoadState({ status: "loading" });
    loadCustomer(customerId).then(
      (customer) => {
        if (!isCancelled) setLoadState({ status: "ready", customer });
      },
      (error: unknown) => {
        if (!isCancelled) setLoadState({ status: "failed", reason: describeFailure(error) });
      },
    );
    return () => {
      isCancelled = true;
    };
  }, [customerId, isConnected, attempt]);

  return loadState;
}

function useTierSave(customerId: number, customer: Customer | null, selectedTier: string | null) {
  const [isSaving, setIsSaving] = useState(false);
  const [failureReason, setFailureReason] = useState<string | null>(null);
  // A change to save: a tier is chosen, and it differs from the one the customer has.
  const change = customer !== null && selectedTier !== null && selectedTier !== customer.tier ? { name: customer.name, tier: selectedTier } : null;

  async function save() {
    if (change === null || isSaving) return;
    setIsSaving(true);
    setFailureReason(null);
    try {
      await saveTier(customerId, change.tier);
      shopify.toast.show(shopify.i18n.translate("toast_saved", { name: change.name, tier: describeTier(change.tier) }));
      window.close();
    } catch (error) {
      setFailureReason(describeFailure(error));
    } finally {
      setIsSaving(false);
    }
  }

  return { isSaving, canSave: change !== null && !isSaving, failureReason, save, clearFailure: () => setFailureReason(null) };
}

function LoadingView() {
  const text = shopify.i18n.translate("loading_text");
  return (
    <s-stack gap="base" alignItems="center">
      <s-spinner accessibilityLabel={text} />
      <s-text>{text}</s-text>
    </s-stack>
  );
}

function OfflineView() {
  const { i18n } = shopify;
  return (
    <s-empty-state heading={i18n.translate("offline_heading")} subheading={i18n.translate("offline_body")}>
      <s-icon slot="graphic" type="info" />
    </s-empty-state>
  );
}

function LoadFailedView({ reason, onRetry }: { reason: string; onRetry: () => void }) {
  const { i18n } = shopify;
  return (
    <s-empty-state heading={i18n.translate("load_failed_heading")} subheading={i18n.translate("load_failed_body", { reason })}>
      <s-icon slot="graphic" type="alert-circle" />
      <s-button slot="primary-action" onClick={onRetry}>
        {i18n.translate("retry_button")}
      </s-button>
    </s-empty-state>
  );
}

function TierForm({ customer, selectedTier, failureReason, onSelect }: { customer: Customer; selectedTier: string | null; failureReason: string | null; onSelect: (tier: string | null) => void }) {
  const { i18n } = shopify;
  return (
    <s-stack gap="base">
      {failureReason === null ? null : (
        <s-banner tone="critical" heading={i18n.translate("save_failed_heading")}>
          {i18n.translate("save_failed_body", { reason: failureReason })}
        </s-banner>
      )}
      <s-text>{describeCurrentTier(customer)}</s-text>
      <s-section heading={i18n.translate("choose_heading")}>
        <s-choice-list values={selectedTier === null ? [] : [selectedTier]} onChange={(event) => onSelect(event.currentTarget.values?.[0] ?? null)}>
          {TIERS.map((tier) => (
            <s-choice key={tier} value={tier}>
              {i18n.translate(`tier_${tier}`)}
            </s-choice>
          ))}
        </s-choice-list>
      </s-section>
    </s-stack>
  );
}

function Extension() {
  const { i18n } = shopify;
  const customerId = shopify.customer.id;
  const isConnected = useIsConnected();
  const [attempt, setAttempt] = useState(0);
  const loadState = useLoadState(customerId, isConnected, attempt);
  const [chosenTier, setChosenTier] = useState<string | null>(null);

  const customer = isConnected && loadState.status === "ready" ? loadState.customer : null;
  const selectedTier = chosenTier ?? customer?.tier ?? null;
  const tierSave = useTierSave(customerId, customer, selectedTier);

  function renderBody() {
    if (!isConnected) return <OfflineView />;
    if (loadState.status === "loading") return <LoadingView />;
    if (loadState.status === "failed") return <LoadFailedView reason={loadState.reason} onRetry={() => setAttempt(attempt + 1)} />;
    return (
      <TierForm
        customer={loadState.customer}
        selectedTier={selectedTier}
        failureReason={tierSave.failureReason}
        onSelect={(tier) => {
          tierSave.clearFailure();
          setChosenTier(tier);
        }}
      />
    );
  }

  return (
    <s-page heading={i18n.translate("modal_heading")}>
      <s-button slot="secondary-actions" variant="primary" loading={tierSave.isSaving} disabled={!tierSave.canSave} onClick={tierSave.save}>
        {i18n.translate("save_button")}
      </s-button>
      <s-scroll-box>
        <s-box padding="base">{renderBody()}</s-box>
      </s-scroll-box>
    </s-page>
  );
}
