import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useRef, useState } from "preact/hooks";

// Replace with your app's own URL. It needs network_access, and it must answer with Access-Control-Allow-Origin: *.
const APP_SERVER_URL = "https://app.example.com";
const REQUEST_TIMEOUT_MS = 10_000;
const DETAILS_MAX_LENGTH = 500;
const ORDERS_URL = "shopify:customer-account/orders";
const REASONS = ["too_small", "too_big", "damaged", "not_as_described", "changed_mind", "other"] as const;

type Reason = (typeof REASONS)[number];
type Status = "editing" | "sending" | "failed" | "sent";
type Line = (typeof shopify.lines.value)[number];
type FormErrors = { items?: string; reason?: string };
type ReturnRequest = { orderId: string; reason: Reason; details: string; items: { lineId: string; quantity: number }[] };

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const order = shopify.order.value;
  if (order === undefined) return <LoadingPage />;
  const lines = shopify.lines.value;
  if (order.cancelledAt !== undefined || lines.length === 0) {
    const bodyKey = order.cancelledAt === undefined ? "no_items_body" : "cancelled_body";
    return (
      <PageShell heading={i18n.translate("page_heading", { name: order.name })}>
        <s-section heading={i18n.translate("nothing_heading", { name: order.name })}>
          <s-stack gap="small-200">
            <s-paragraph color="subdued">{i18n.translate(bodyKey)}</s-paragraph>
            <s-button href={ORDERS_URL}>{i18n.translate("back_button")}</s-button>
          </s-stack>
        </s-section>
      </PageShell>
    );
  }
  return <ReturnForm orderId={order.id} orderName={order.name} lines={lines} />;
}

// The order is empty on the first render, so the page keeps its place and waits (CAC-ORD-01).
function LoadingPage() {
  const { i18n } = shopify;
  return (
    <s-page heading={i18n.translate("loading")}>
      <s-section accessibilityLabel={i18n.translate("loading")}>
        <s-stack gap="base">
          <s-skeleton-paragraph />
          <s-skeleton-paragraph />
        </s-stack>
      </s-section>
    </s-page>
  );
}

function PageShell({ heading, children }: { heading: string; children: preact.ComponentChildren }) {
  return (
    <s-page heading={heading}>
      <s-button slot="breadcrumb-actions" href={ORDERS_URL} accessibilityLabel={shopify.i18n.translate("back_label")}>
        {shopify.i18n.translate("breadcrumb_orders")}
      </s-button>
      {children}
    </s-page>
  );
}

function ReturnForm({ orderId, orderName, lines }: { orderId: string; orderName: string; lines: Line[] }) {
  const { i18n } = shopify;
  const [status, setStatus] = useState<Status>("editing");
  const [selectedLineIds, setSelectedLineIds] = useState<string[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<Reason | undefined>(undefined);
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [reference, setReference] = useState<string | undefined>(undefined);
  // Only the newest attempt may change the page, so an older answer never replaces a newer one.
  const latestAttemptId = useRef(0);
  // Sent as the Idempotency-Key. It stays the same while the customer presses Send again without changing anything,
  // so the server can recognise a second try of a request that already went through.
  const idempotencyKey = useRef(createIdempotencyKey(orderId));

  function edit(change: () => void) {
    idempotencyKey.current = createIdempotencyKey(orderId);
    change();
  }

  async function submit() {
    if (status === "sending") return;
    setErrors(findErrors(selectedLineIds, reason));
    if (reason === undefined || selectedLineIds.length === 0) return;
    const request = buildRequest({ orderId, selectedLineIds, quantities, reason, details });
    latestAttemptId.current += 1;
    const attemptId = latestAttemptId.current;
    setStatus("sending");
    try {
      const sentReference = await sendReturnRequest(request, idempotencyKey.current);
      if (attemptId !== latestAttemptId.current) return;
      setReference(sentReference);
      setStatus("sent");
    } catch {
      // The request may have reached the server before it failed, so the page never says it was not sent.
      if (attemptId === latestAttemptId.current) setStatus("failed");
    }
  }

  if (status === "sent") return <SentPage orderName={orderName} reference={reference} />;
  const isDisabled = status === "sending";
  return (
    <PageShell heading={i18n.translate("page_heading", { name: orderName })}>
      {status === "failed" ? (
        <s-banner tone="critical" heading={i18n.translate("failed_heading")}>
          <s-paragraph>{i18n.translate("failed_body")}</s-paragraph>
        </s-banner>
      ) : null}
      <s-form onSubmit={submit}>
        <s-stack gap="large">
          <s-section accessibilityLabel={i18n.translate("items_label")}>
            <s-choice-list
              multiple
              label={i18n.translate("items_label")}
              values={selectedLineIds}
              error={errors.items}
              disabled={isDisabled}
              onChange={(event) => edit(() => setSelectedLineIds(readTargetValues(event)))}
            >
              {lines.map((line) => (
                <LineChoice
                  key={line.id}
                  line={line}
                  quantity={quantities[line.id] ?? line.quantity}
                  isDisabled={isDisabled}
                  onQuantityChange={(quantity) => edit(() => setQuantities((current) => ({ ...current, [line.id]: quantity })))}
                />
              ))}
            </s-choice-list>
          </s-section>
          <s-section accessibilityLabel={i18n.translate("reason_section_label")}>
            <s-stack gap="base">
              <s-select
                label={i18n.translate("reason_label")}
                placeholder={i18n.translate("reason_placeholder")}
                value={reason ?? ""}
                error={errors.reason}
                disabled={isDisabled}
                required
                onChange={(event) => edit(() => setReason(readReason(readTargetValue(event))))}
              >
                {REASONS.map((value) => (
                  <s-option key={value} value={value}>
                    {i18n.translate(`reason_${value}`)}
                  </s-option>
                ))}
              </s-select>
              <s-text-area
                label={i18n.translate("details_label")}
                value={details}
                rows={4}
                maxLength={DETAILS_MAX_LENGTH}
                disabled={isDisabled}
                onInput={(event) => edit(() => setDetails(readTargetValue(event)))}
              />
            </s-stack>
          </s-section>
          <s-button type="submit" variant="primary" loading={isDisabled}>
            {i18n.translate("submit_button")}
          </s-button>
        </s-stack>
      </s-form>
    </PageShell>
  );
}

function LineChoice({ line, quantity, isDisabled, onQuantityChange }: { line: Line; quantity: number; isDisabled: boolean; onQuantityChange: (quantity: number) => void }) {
  const { i18n } = shopify;
  const price = i18n.formatCurrency(line.cost.totalAmount.amount, { currency: line.cost.totalAmount.currencyCode });
  return (
    <s-choice value={line.id}>
      {line.merchandise.title}
      <s-text slot="details" color="subdued">
        {line.merchandise.subtitle ?? ""}
      </s-text>
      <s-text slot="secondary-content">{i18n.translate("line_summary", { quantity: line.quantity, price })}</s-text>
      {line.quantity > 1 ? (
        <s-select
          slot="selected-content"
          label={i18n.translate("quantity_label")}
          value={String(quantity)}
          disabled={isDisabled}
          onChange={(event) => onQuantityChange(Number(readTargetValue(event)))}
        >
          {Array.from({ length: line.quantity }, (_option, index) => (
            <s-option key={index} value={String(index + 1)}>
              {String(index + 1)}
            </s-option>
          ))}
        </s-select>
      ) : null}
    </s-choice>
  );
}

function SentPage({ orderName, reference }: { orderName: string; reference: string | undefined }) {
  const { i18n } = shopify;
  return (
    <PageShell heading={i18n.translate("page_heading", { name: orderName })}>
      <s-banner tone="success" heading={i18n.translate("sent_heading", { name: orderName })}>
        <s-stack gap="small-200">
          <s-paragraph>{i18n.translate("sent_body")}</s-paragraph>
          {reference === undefined ? null : <s-text color="subdued">{i18n.translate("sent_reference", { reference })}</s-text>}
        </s-stack>
      </s-banner>
      <s-button href={ORDERS_URL}>{i18n.translate("back_button")}</s-button>
    </PageShell>
  );
}

function buildRequest({
  orderId,
  selectedLineIds,
  quantities,
  reason,
  details,
}: {
  orderId: string;
  selectedLineIds: string[];
  quantities: Record<string, number>;
  reason: Reason;
  details: string;
}): ReturnRequest {
  const lines = shopify.lines.value;
  const items = selectedLineIds.flatMap((lineId) => {
    const line = lines.find((candidate) => candidate.id === lineId);
    return line === undefined ? [] : [{ lineId, quantity: quantities[lineId] ?? line.quantity }];
  });
  return { orderId, reason, details: details.trim(), items };
}

function findErrors(selectedLineIds: string[], reason: Reason | undefined): FormErrors {
  const { i18n } = shopify;
  return {
    ...(selectedLineIds.length === 0 ? { items: i18n.translate("items_error") } : {}),
    ...(reason === undefined ? { reason: i18n.translate("reason_error") } : {}),
  };
}

// The change events are typed as plain Event, so the field's own value is read with a guard.
function readTargetValue(event: Event): string {
  const target = event.currentTarget;
  return target !== null && "value" in target && typeof target.value === "string" ? target.value : "";
}

function readTargetValues(event: Event): string[] {
  const target = event.currentTarget;
  if (target === null || !("values" in target) || !Array.isArray(target.values)) return [];
  return target.values.filter((value): value is string => typeof value === "string");
}

function readReason(value: string): Reason | undefined {
  return REASONS.find((reason) => reason === value);
}

function createIdempotencyKey(orderId: string): string {
  return `${orderId}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2)}`;
}

// The session token proves who the customer is. The server reads the customer from it and never from the request.
async function sendReturnRequest(request: ReturnRequest, idempotencyKey: string): Promise<string | undefined> {
  const token = await shopify.sessionToken.get();
  const response = await withTimeout(
    fetch(`${APP_SERVER_URL}/returns`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(request),
    }),
  );
  if (!response.ok) throw new Error(`The app server answered with status ${response.status}`);
  const body: unknown = await response.json();
  return isRecord(body) && typeof body.reference === "string" ? body.reference : undefined;
}

// A request that hangs would leave the button spinning, so give up after REQUEST_TIMEOUT_MS.
// The request itself cannot be cancelled and may still finish, which is why a timeout says the request did not finish.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The request timed out")), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
