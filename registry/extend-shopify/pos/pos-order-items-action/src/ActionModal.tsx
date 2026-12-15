import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

const DIRECT_API_URL = "shopify:admin/api/graphql.json";
// Change this to your app's HTTPS endpoint. POS refuses to fetch anything that is not HTTPS.
const REPAIR_REQUESTS_URL = "https://your-app.example.com/api/repair-requests";
const REQUEST_TIMEOUT_MS = 10_000;
const LINES_PER_PAGE = 50;
const NOTE_MAX_LENGTH = 200;
const MIN_QUANTITY = 1;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_CONFLICT = 409;
const HTTP_CLIENT_ERROR = 400;
const HTTP_SERVER_ERROR = 500;

// Direct API access needs the read_orders access scope in the app's TOML file. Without read_all_orders it sees about 60 days of orders.
const ORDER_LINES_QUERY = `#graphql
  query OrderLines($id: ID!, $first: Int!, $after: String) {
    order(id: $id) {
      lineItems(first: $first, after: $after) {
        nodes {
          id
          name
          currentQuantity
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

type FailureKey = "reason_connection" | "reason_timeout" | "reason_server" | "reason_unexpected" | "reason_no_order" | "reason_no_token" | "reason_unauthorized" | "reason_conflict" | "reason_refused";

export type OrderLine = { id: string; name: string; quantity: number };

export type LinePage = { lines: OrderLine[]; nextCursor: string | null };

// A refused line with no reason from the app has a null reason, and the screen says the app didn't say why.
export type RefusedLine = { id: string; reason: string | null };

export type RepairAnswer = { sentIds: string[]; refused: RefusedLine[] };

export type RepairRequestBody = { orderId: string; note: string; items: { lineItemId: string; quantity: number }[] };

type LoadState = { status: "loading" } | { status: "failed"; reason: string } | { status: "ready"; lines: OrderLine[] };

// `isOutcomeUnknown` is true when the request may have reached the app: a timeout, a dropped connection or a 5xx.
type SubmitFailure = { reason: string; isOutcomeUnknown: boolean };

// A text from the app is safe to show staff. A key names one of this template's own failure texts.
class RequestError extends Error {
  readonly key: FailureKey | null;
  readonly isOutcomeUnknown: boolean;

  constructor(detail: FailureKey | { text: string }, { isOutcomeUnknown = false }: { isOutcomeUnknown?: boolean } = {}) {
    super(typeof detail === "string" ? detail : detail.text);
    this.key = typeof detail === "string" ? detail : null;
    this.isOutcomeUnknown = isOutcomeUnknown;
  }
}

export default async () => {
  render(<Extension />, document.body);
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readField(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined;
}

/** A copy of the record without these keys. */
export function omitKeys<T>(record: Record<string, T>, keys: readonly string[]): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)));
}

export function toOrderGid(orderId: number): string {
  return `gid://shopify/Order/${orderId}`;
}

function readLine(node: unknown): OrderLine | null {
  const id = readField(node, "id");
  const name = readField(node, "name");
  const quantity = readField(node, "currentQuantity");
  if (typeof id !== "string" || typeof name !== "string" || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 0) {
    throw new RequestError("reason_unexpected");
  }
  // A line whose units were all refunded or removed has nothing left to repair.
  return quantity === 0 ? null : { id, name, quantity };
}

/** One page of the order's lines, and the cursor of the page after it. Null when this was the last page. */
export function readLinePage(data: unknown): LinePage {
  const order = readField(data, "order");
  if (order === null) throw new RequestError("reason_no_order");
  const connection = readField(order, "lineItems");
  const nodes = readField(connection, "nodes");
  const pageInfo = readField(connection, "pageInfo");
  if (!Array.isArray(nodes) || !isRecord(pageInfo) || typeof pageInfo.hasNextPage !== "boolean") throw new RequestError("reason_unexpected");
  const lines = nodes.flatMap((node) => readLine(node) ?? []);
  if (!pageInfo.hasNextPage) return { lines, nextCursor: null };
  if (typeof pageInfo.endCursor !== "string") throw new RequestError("reason_unexpected");
  return { lines, nextCursor: pageInfo.endCursor };
}

// GraphQL reports a failed request in `errors`. Its messages are safe to show staff.
function joinMessages(entries: unknown): string | null {
  if (!Array.isArray(entries) || entries.length === 0) return null;
  const messages = entries.map((entry) => readField(entry, "message")).filter((message): message is string => typeof message === "string");
  return messages.join(" ") || null;
}

// A request that hangs would leave staff on a spinner. The timer rejects, and the request itself keeps running.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new RequestError("reason_timeout", { isOutcomeUnknown: true })), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function sendToAdmin(variables: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(DIRECT_API_URL, { method: "POST", body: JSON.stringify({ query: ORDER_LINES_QUERY, variables }) });
  const payload: unknown = await response.json();
  const errorMessage = joinMessages(readField(payload, "errors"));
  if (errorMessage !== null) throw new RequestError({ text: errorMessage });
  if (!response.ok) throw new RequestError("reason_server");
  return readField(payload, "data");
}

/** Every page of the order's lines, however many there are. */
async function loadOrderLines(orderId: number): Promise<OrderLine[]> {
  const lines: OrderLine[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | null = null;
  while (true) {
    const page = readLinePage(await withTimeout(sendToAdmin({ id: toOrderGid(orderId), first: LINES_PER_PAGE, after: cursor })));
    lines.push(...page.lines);
    if (page.nextCursor === null) return lines;
    // An app that gives the same cursor twice would have this loop ask for the same page for ever.
    if (seenCursors.has(page.nextCursor)) throw new RequestError("reason_unexpected");
    seenCursors.add(page.nextCursor);
    cursor = page.nextCursor;
  }
}

/** A whole number from 1 to the units on the line, or null when the text is anything else. */
export function readQuantity(raw: string, max: number): number | null {
  if (!/^\d+$/.test(raw.trim())) return null;
  const quantity = Number(raw);
  return quantity >= MIN_QUANTITY && quantity <= max ? quantity : null;
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function buildRepairBody(orderId: number, note: string, items: { lineItemId: string; quantity: number }[]): RepairRequestBody {
  return { orderId: toOrderGid(orderId), note: note.trim(), items };
}

function readRefusalReason(entry: unknown): string | null {
  const reason = readField(entry, "reason");
  return typeof reason === "string" && reason.trim() !== "" ? reason : null;
}

/**
 * What the app did with each requested line. A line the app names in neither list is treated as not accepted, so it
 * stays selected. A line the app names that was never requested is ignored.
 */
export function readRepairAnswer(payload: unknown, requestedIds: readonly string[]): RepairAnswer {
  const accepted = readField(payload, "accepted");
  const refused = readField(payload, "refused");
  // The app answered with success but not in a shape that says what happened to each line, so the request may well exist.
  if (!Array.isArray(accepted) || !Array.isArray(refused)) throw new RequestError("reason_unexpected", { isOutcomeUnknown: true });
  const refusals = new Map<string, string | null>();
  for (const entry of refused) {
    const id = readField(entry, "lineItemId");
    if (typeof id === "string") refusals.set(id, readRefusalReason(entry));
  }
  const acceptedIds = new Set(accepted.map((entry) => readField(entry, "lineItemId")).filter((id): id is string => typeof id === "string"));
  const sentIds = requestedIds.filter((id) => acceptedIds.has(id) && !refusals.has(id));
  const refusedLines = requestedIds.filter((id) => !sentIds.includes(id)).map((id) => ({ id, reason: refusals.get(id) ?? null }));
  return { sentIds, refused: refusedLines };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// The app's own words for a refusal, when it sends one in `error`.
function readAppError(payload: unknown): RequestError {
  const message = readField(payload, "error");
  return typeof message === "string" && message.trim() !== "" ? new RequestError({ text: message }) : new RequestError("reason_refused");
}

/** Turns the app's HTTP answer into either its per-line answer or an error that says whether the request may have been created. */
export function interpretReply(status: number, payload: unknown, requestedIds: readonly string[]): RepairAnswer {
  if (status >= HTTP_SERVER_ERROR) throw new RequestError("reason_server", { isOutcomeUnknown: true });
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) throw new RequestError("reason_unauthorized");
  if (status === HTTP_CONFLICT) throw new RequestError("reason_conflict");
  if (status >= HTTP_CLIENT_ERROR) throw readAppError(payload);
  return readRepairAnswer(payload, requestedIds);
}

// A new session token for every request: they expire a minute after they are issued.
async function postRepairRequest(body: RepairRequestBody, idempotencyKey: string): Promise<RepairAnswer> {
  const token = await shopify.session.getSessionToken();
  if (token === undefined) throw new RequestError("reason_no_token");
  let response: Response;
  try {
    response = await fetch(REPAIR_REQUESTS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(body),
    });
  } catch {
    // fetch rejects with a TypeError when no answer came back, so the request may still have arrived.
    throw new RequestError("reason_connection", { isOutcomeUnknown: true });
  }
  return interpretReply(response.status, await readJson(response), body.items.map((item) => item.lineItemId));
}

function describeFailure(error: unknown): SubmitFailure {
  if (error instanceof RequestError) return { reason: error.key === null ? error.message : shopify.i18n.translate(error.key), isOutcomeUnknown: error.isOutcomeUnknown };
  return { reason: shopify.i18n.translate("reason_unexpected"), isOutcomeUnknown: false };
}

function useIsConnected(): boolean {
  const [isConnected, setIsConnected] = useState(shopify.connectivity.current.value.internetConnected === "Connected");
  useEffect(() => shopify.connectivity.current.subscribe((state) => setIsConnected(state.internetConnected === "Connected")), []);
  return isConnected;
}

// Loads again when the connection comes back, or when `attempt` changes because staff tapped Try again.
function useOrderLines(orderId: number, isConnected: boolean, attempt: number): LoadState {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (!isConnected) return undefined;
    let isCancelled = false;
    setLoadState({ status: "loading" });
    loadOrderLines(orderId).then(
      (lines) => {
        if (!isCancelled) setLoadState({ status: "ready", lines });
      },
      (error: unknown) => {
        if (!isCancelled) setLoadState({ status: "failed", reason: describeFailure(error).reason });
      },
    );
    return () => {
      isCancelled = true;
    };
  }, [orderId, isConnected, attempt]);

  return loadState;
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

function EmptyView() {
  const { i18n } = shopify;
  return <s-empty-state heading={i18n.translate("empty_heading")} subheading={i18n.translate("empty_body")} />;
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

function SubmitFailureBanner({ failure }: { failure: SubmitFailure }) {
  const { i18n } = shopify;
  if (failure.isOutcomeUnknown) {
    return (
      <s-banner tone="critical" heading={i18n.translate("unknown_heading")}>
        {i18n.translate("unknown_body", { reason: failure.reason })}
      </s-banner>
    );
  }
  return (
    <s-banner tone="critical" heading={i18n.translate("refused_heading")}>
      {i18n.translate("refused_body", { reason: failure.reason })}
    </s-banner>
  );
}

function PartialBanner({ acceptedCount, totalCount }: { acceptedCount: number; totalCount: number }) {
  const { i18n } = shopify;
  if (acceptedCount === 0) {
    return (
      <s-banner tone="critical" heading={i18n.translate("none_accepted_heading")}>
        {i18n.translate("none_accepted_body")}
      </s-banner>
    );
  }
  return (
    <s-banner tone="warning" heading={i18n.translate("partial_heading")}>
      {i18n.translate("partial_body", { accepted: acceptedCount, total: totalCount })}
    </s-banner>
  );
}

type LineRowProps = {
  line: OrderLine;
  rawQuantity: string | undefined;
  isSent: boolean;
  isLocked: boolean;
  refusal: RefusedLine | undefined;
  onToggle: (isSelected: boolean) => void;
  onQuantity: (raw: string) => void;
};

function describeLine(line: OrderLine, isSent: boolean): string {
  const { i18n } = shopify;
  const quantity = i18n.translate("line_quantity", { quantity: line.quantity });
  return isSent ? `${quantity}. ${i18n.translate("line_sent")}` : quantity;
}

function describeRefusal(refusal: RefusedLine | undefined): string | undefined {
  if (refusal === undefined) return undefined;
  return shopify.i18n.translate("line_not_accepted", { reason: refusal.reason ?? shopify.i18n.translate("reason_not_given") });
}

function LineRow({ line, rawQuantity, isSent, isLocked, refusal, onToggle, onQuantity }: LineRowProps) {
  const { i18n } = shopify;
  const isSelected = rawQuantity !== undefined;
  const hasInvalidQuantity = isSelected && readQuantity(rawQuantity, line.quantity) === null;
  return (
    <s-stack gap="small">
      <s-switch
        label={line.name}
        details={describeLine(line, isSent)}
        checked={isSelected}
        disabled={isSent || isLocked}
        error={describeRefusal(refusal)}
        onChange={(event) => onToggle(event.currentTarget.checked ?? false)}
      />
      {isSelected && line.quantity > MIN_QUANTITY ? (
        <s-number-field
          label={i18n.translate("quantity_label")}
          details={i18n.translate("quantity_details", { max: line.quantity })}
          error={hasInvalidQuantity ? i18n.translate("error_quantity", { min: MIN_QUANTITY, max: line.quantity }) : undefined}
          inputMode="numeric"
          min={MIN_QUANTITY}
          max={line.quantity}
          disabled={isLocked}
          value={rawQuantity}
          onInput={(event) => onQuantity(event.currentTarget.value ?? "")}
        />
      ) : null}
    </s-stack>
  );
}

type SubmitOptions = { orderId: number; orderName: string; lines: OrderLine[]; selection: Record<string, string>; note: string };

type SubmitState = {
  isSubmitting: boolean;
  failure: SubmitFailure | null;
  sentIds: string[];
  refusals: Record<string, RefusedLine>;
  hasPartialAnswer: boolean;
  /** True after a send that may have reached the app: the only next send is that same request again. */
  hasUnknownOutcome: boolean;
  isLocked: boolean;
  submit: () => Promise<void>;
  forgetRefusal: (lineId: string) => void;
  /** Takes down a refusal banner once staff change the request. A banner that says the outcome is unknown stays until a send answers. */
  clearFailure: () => void;
};

function listRequestedItems(lines: OrderLine[], selection: Record<string, string>, sentIds: string[]): { lineItemId: string; quantity: number }[] {
  return lines.flatMap((line) => {
    const raw = selection[line.id];
    const quantity = raw === undefined || sentIds.includes(line.id) ? null : readQuantity(raw, line.quantity);
    return quantity === null ? [] : [{ lineItemId: line.id, quantity }];
  });
}

function useRepairSubmit({ orderId, orderName, lines, selection, note }: SubmitOptions, onAccepted: (sentIds: string[]) => void): SubmitState {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failure, setFailure] = useState<SubmitFailure | null>(null);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [refusals, setRefusals] = useState<Record<string, RefusedLine>>({});
  const [hasPartialAnswer, setHasPartialAnswer] = useState(false);
  // The request whose outcome is unknown. Send again resends this body with this key, however the order's lines
  // have reloaded since, so the app can tell it is a retry and not a second request.
  const attempt = useRef<{ body: RepairRequestBody; key: string } | null>(null);

  async function submit(): Promise<void> {
    const items = listRequestedItems(lines, selection, sentIds);
    if ((items.length === 0 && attempt.current === null) || isSubmitting) return;
    attempt.current ??= { body: buildRepairBody(orderId, note, items), key: createIdempotencyKey() };
    const { body, key } = attempt.current;
    setIsSubmitting(true);
    setFailure(null);
    // The timer settles this await once. An answer that arrives after it gave up goes nowhere, and Send is off while a send is waiting, so two sends never overlap.
    try {
      const answer = await withTimeout(postRepairRequest(body, key));
      attempt.current = null;
      const allSentIds = [...sentIds, ...answer.sentIds];
      setSentIds(allSentIds);
      onAccepted(answer.sentIds);
      setRefusals(Object.fromEntries(answer.refused.map((refusal) => [refusal.id, refusal])));
      if (answer.refused.length === 0) {
        const unitCount = body.items.reduce((total, item) => total + item.quantity, 0);
        shopify.toast.show(shopify.i18n.translate("toast_sent", { count: unitCount, name: orderName }));
        window.close();
        return;
      }
      setHasPartialAnswer(true);
    } catch (error) {
      const described = describeFailure(error);
      // The app said it did not create anything, so the next send is a new request.
      if (!described.isOutcomeUnknown) attempt.current = null;
      setFailure(described);
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    isSubmitting,
    failure,
    sentIds,
    refusals,
    hasPartialAnswer,
    hasUnknownOutcome: failure?.isOutcomeUnknown === true,
    isLocked: isSubmitting || failure?.isOutcomeUnknown === true,
    submit,
    forgetRefusal: (lineId) => setRefusals((previous) => omitKeys(previous, [lineId])),
    clearFailure: () => setFailure((previous) => (previous?.isOutcomeUnknown ? previous : null)),
  };
}

function RepairForm({
  lines,
  selection,
  note,
  repair,
  onToggle,
  onQuantity,
  onNote,
}: {
  lines: OrderLine[];
  selection: Record<string, string>;
  note: string;
  repair: SubmitState;
  onToggle: (line: OrderLine, isSelected: boolean) => void;
  onQuantity: (line: OrderLine, raw: string) => void;
  onNote: (note: string) => void;
}) {
  const { i18n } = shopify;
  const refusedCount = Object.keys(repair.refusals).length;
  return (
    <s-stack gap="base">
      {repair.failure === null ? null : <SubmitFailureBanner failure={repair.failure} />}
      {repair.hasPartialAnswer ? <PartialBanner acceptedCount={repair.sentIds.length} totalCount={repair.sentIds.length + refusedCount} /> : null}
      <s-stack gap="base">
        {lines.map((line) => (
          <LineRow
            key={line.id}
            line={line}
            rawQuantity={selection[line.id]}
            isSent={repair.sentIds.includes(line.id)}
            isLocked={repair.isLocked}
            refusal={repair.refusals[line.id]}
            onToggle={(isSelected) => onToggle(line, isSelected)}
            onQuantity={(raw) => onQuantity(line, raw)}
          />
        ))}
      </s-stack>
      <s-text-area
        label={i18n.translate("note_label")}
        details={i18n.translate("note_details", { max: NOTE_MAX_LENGTH })}
        maxLength={NOTE_MAX_LENGTH}
        rows={3}
        required
        disabled={repair.isLocked}
        value={note}
        onInput={(event) => onNote(event.currentTarget.value ?? "")}
      />
    </s-stack>
  );
}

function Extension() {
  const { i18n } = shopify;
  const { id: orderId, name: orderName } = shopify.order;
  const isConnected = useIsConnected();
  const [attempt, setAttempt] = useState(0);
  const loadState = useOrderLines(orderId, isConnected, attempt);
  // The units chosen for each selected line, as typed. A line that is not here is not selected.
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const lines = loadState.status === "ready" ? loadState.lines : [];
  const repair = useRepairSubmit({ orderId, orderName, lines, selection, note }, (sentIds) => setSelection((previous) => omitKeys(previous, sentIds)));

  const requestedItems = listRequestedItems(lines, selection, repair.sentIds);
  const selectedCount = Object.keys(selection).length;
  // After a send with an unknown outcome the controls are locked, so the original request is what goes again, not the reloaded lines.
  const isNewRequestReady = requestedItems.length === selectedCount && selectedCount > 0 && note.trim() !== "";
  const canSubmit = isConnected && loadState.status === "ready" && (repair.hasUnknownOutcome || isNewRequestReady) && !repair.isSubmitting;

  function toggleLine(line: OrderLine, isSelected: boolean) {
    repair.forgetRefusal(line.id);
    repair.clearFailure();
    setSelection((previous) => (isSelected ? { ...previous, [line.id]: String(MIN_QUANTITY) } : omitKeys(previous, [line.id])));
  }

  function renderBody() {
    if (!isConnected) return <OfflineView />;
    if (loadState.status === "loading") return <LoadingView />;
    if (loadState.status === "failed") return <LoadFailedView reason={loadState.reason} onRetry={() => setAttempt(attempt + 1)} />;
    if (loadState.lines.length === 0) return <EmptyView />;
    return (
      <s-stack gap="base">
        <s-text>{i18n.translate("order_summary", { name: orderName })}</s-text>
        <RepairForm
          lines={loadState.lines}
          selection={selection}
          note={note}
          repair={repair}
          onToggle={toggleLine}
          onQuantity={(line, raw) => {
            repair.clearFailure();
            setSelection((previous) => ({ ...previous, [line.id]: raw }));
          }}
          onNote={(text) => {
            repair.clearFailure();
            setNote(text);
          }}
        />
      </s-stack>
    );
  }

  return (
    <s-page heading={i18n.translate("modal_heading")}>
      <s-button slot="secondary-actions" variant="primary" loading={repair.isSubmitting} disabled={!canSubmit} onClick={repair.submit}>
        {i18n.translate(repair.failure?.isOutcomeUnknown ? "send_again_button" : "submit_button")}
      </s-button>
      <s-scroll-box>
        <s-box padding="base">{renderBody()}</s-box>
      </s-scroll-box>
    </s-page>
  );
}
