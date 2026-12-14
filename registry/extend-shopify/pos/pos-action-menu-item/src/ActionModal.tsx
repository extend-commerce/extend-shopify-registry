import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

const DIRECT_API_URL = "shopify:admin/api/graphql.json";
const REQUEST_TIMEOUT_MS = 10_000;
const STALE_CODE = "STALE_OBJECT";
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
        compareDigest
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
        code
      }
    }
  }
`;

type Customer = { name: string; tier: string | null; tierDigest: string | null };
type SaveFailure = { status: "failed"; reason: string } | { status: "changed" };
type LoadState = { status: "loading" } | { status: "failed"; reason: string } | { status: "ready"; customer: Customer };

// Its message is safe to show staff. Any other error is a broken connection or an unexpected answer.
class AdminRequestError extends Error {}

// The stored tier is not the one this screen read: an earlier save landed late, or someone else saved.
class TierChangedError extends Error {}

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

// Shopify's fingerprint of the stored value, or null when the customer has none yet. A save sends it back, and Shopify
// refuses the save when the stored value is no longer the one this screen read.
function readDigest(metafield: unknown): string | null {
  if (!isRecord(metafield)) return null;
  if (typeof metafield.compareDigest !== "string") throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  return metafield.compareDigest;
}

function readCustomer(data: unknown): Customer {
  const customer = readField(data, "customer");
  if (customer === null) throw new AdminRequestError(shopify.i18n.translate("reason_no_customer"));
  const name = readField(customer, "displayName");
  if (typeof name !== "string") throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  const metafield = readField(customer, "metafield");
  const tier = readField(metafield, "value");
  return { name, tier: typeof tier === "string" ? tier : null, tierDigest: readDigest(metafield) };
}

async function loadCustomer(customerId: number): Promise<Customer> {
  const data = await requestAdmin(LOYALTY_TIER_QUERY, { id: toCustomerGid(customerId), namespace: TIER_METAFIELD.namespace, key: TIER_METAFIELD.key });
  return readCustomer(data);
}

// A request that timed out can still reach Shopify later. Its digest is old by then, so it cannot replace a newer tier.
async function saveTier(customerId: number, tier: string, tierDigest: string | null): Promise<void> {
  const metafield = { ownerId: toCustomerGid(customerId), ...TIER_METAFIELD, value: tier, compareDigest: tierDigest };
  const data = await requestAdmin(SET_LOYALTY_TIER_MUTATION, { metafields: [metafield] });
  const userErrors = readField(readField(data, "metafieldsSet"), "userErrors");
  if (!Array.isArray(userErrors)) throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  if (userErrors.some((userError) => readField(userError, "code") === STALE_CODE)) throw new TierChangedError();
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
function useLoadState(customerId: number, isConnected: boolean, attempt: number) {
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

  return { loadState, replaceCustomer: (customer: Customer) => setLoadState({ status: "ready", customer }) };
}

type TierSaveOptions = { customerId: number; customer: Customer | null; selectedTier: string | null; onCustomerChanged: (customer: Customer) => void };

function useTierSave({ customerId, customer, selectedTier, onCustomerChanged }: TierSaveOptions) {
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  // A change to save: a tier is chosen, and it differs from the one the customer has.
  const change = customer !== null && selectedTier !== null && selectedTier !== customer.tier ? { name: customer.name, tier: selectedTier, tierDigest: customer.tierDigest } : null;

  // Puts the tier that is there now on the screen, so staff see it before they save over it.
  async function showChangedTier(): Promise<SaveFailure> {
    try {
      onCustomerChanged(await loadCustomer(customerId));
      return { status: "changed" };
    } catch (error) {
      return { status: "failed", reason: describeFailure(error) };
    }
  }

  async function save() {
    if (change === null || isSaving) return;
    setIsSaving(true);
    setFailure(null);
    try {
      await saveTier(customerId, change.tier, change.tierDigest);
      shopify.toast.show(shopify.i18n.translate("toast_saved", { name: change.name, tier: describeTier(change.tier) }));
      window.close();
    } catch (error) {
      setFailure(error instanceof TierChangedError ? await showChangedTier() : { status: "failed", reason: describeFailure(error) });
    } finally {
      setIsSaving(false);
    }
  }

  return { isSaving, canSave: change !== null && !isSaving, failure, save, clearFailure: () => setFailure(null) };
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

function SaveFailureBanner({ failure }: { failure: SaveFailure }) {
  const { i18n } = shopify;
  if (failure.status === "changed") {
    return (
      <s-banner tone="warning" heading={i18n.translate("tier_changed_heading")}>
        {i18n.translate("tier_changed_body")}
      </s-banner>
    );
  }
  return (
    <s-banner tone="critical" heading={i18n.translate("save_failed_heading")}>
      {i18n.translate("save_failed_body", { reason: failure.reason })}
    </s-banner>
  );
}

function TierForm({ customer, selectedTier, failure, onSelect }: { customer: Customer; selectedTier: string | null; failure: SaveFailure | null; onSelect: (tier: string | null) => void }) {
  const { i18n } = shopify;
  return (
    <s-stack gap="base">
      {failure === null ? null : <SaveFailureBanner failure={failure} />}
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
  const { loadState, replaceCustomer } = useLoadState(customerId, isConnected, attempt);
  const [chosenTier, setChosenTier] = useState<string | null>(null);

  const customer = isConnected && loadState.status === "ready" ? loadState.customer : null;
  const selectedTier = chosenTier ?? customer?.tier ?? null;
  const tierSave = useTierSave({ customerId, customer, selectedTier, onCustomerChanged: replaceCustomer });

  function renderBody() {
    if (!isConnected) return <OfflineView />;
    if (loadState.status === "loading") return <LoadingView />;
    if (loadState.status === "failed") return <LoadFailedView reason={loadState.reason} onRetry={() => setAttempt(attempt + 1)} />;
    return (
      <TierForm
        customer={loadState.customer}
        selectedTier={selectedTier}
        failure={tierSave.failure}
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
