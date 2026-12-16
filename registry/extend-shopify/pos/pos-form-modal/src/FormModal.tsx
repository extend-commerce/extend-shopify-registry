import "@shopify/ui-extensions/preact";
import { render, type ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";

const DIRECT_API_URL = "shopify:admin/api/graphql.json";
const REQUEST_TIMEOUT_MS = 10_000;
// The whole note is one JSON metafield on the customer. Change this to the metafield your shop already uses.
const NOTE_METAFIELD = { namespace: "custom", key: "contact_note", type: "json" };
const CONTACT_METHODS = ["email", "phone", "text", "in_store"] as const;
const SUBJECT_MAX_LENGTH = 60;
const NOTE_MAX_LENGTH = 500;
const EMAIL_MAX_LENGTH = 254;
const ATTEMPTS = { min: 1, max: 5, initial: 3 };
// A text field shows how many characters are left once this share of its limit remains.
const NEAR_LIMIT_SHARE = 0.2;
const STALE_CODE = "STALE_OBJECT";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Direct API access needs the read_customers and write_customers access scopes in the app's TOML file.
const CONTACT_NOTE_QUERY = `#graphql
  query ContactNote($id: ID!, $namespace: String!, $key: String!) {
    customer(id: $id) {
      displayName
      metafield(namespace: $namespace, key: $key) {
        value
        compareDigest
      }
    }
  }
`;

const SAVE_CONTACT_NOTE_MUTATION = `#graphql
  mutation SaveContactNote($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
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

type ContactMethod = (typeof CONTACT_METHODS)[number];
type FormValues = { subject: string; method: ContactMethod | null; email: string; attempts: string; followUpOn: string; note: string };
type FieldName = keyof FormValues;
type FieldErrors = Partial<Record<FieldName, string>>;
type Customer = { name: string; values: FormValues; noteDigest: string | null };
type SaveFailure = { status: "failed"; reason: string } | { status: "changed" };
type LoadState = { status: "loading" } | { status: "failed"; reason: string } | { status: "ready"; customer: Customer };

const EMPTY_VALUES: FormValues = { subject: "", method: null, email: "", attempts: String(ATTEMPTS.initial), followUpOn: "", note: "" };

// Its message is safe to show staff. Any other error is a broken connection or an unexpected answer.
class AdminRequestError extends Error {}

// The stored note is not the one this screen read: an earlier save landed late, or someone else saved.
class NoteChangedError extends Error {}

export default async () => {
  render(<Extension />, document.body);
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readField(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined;
}

function readString(value: unknown, key: string): string {
  const field = readField(value, key);
  return typeof field === "string" ? field : "";
}

function isContactMethod(value: unknown): value is ContactMethod {
  return CONTACT_METHODS.some((method) => method === value);
}

function toCustomerGid(customerId: number): string {
  return `gid://shopify/Customer/${customerId}`;
}

// A date as the date field writes it, `YYYY-MM-DD`, so two dates compare as plain text.
function toDateText(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function readAttempts(text: string): number | null {
  const attempts = Number(text);
  return text.trim() !== "" && Number.isInteger(attempts) && attempts >= ATTEMPTS.min && attempts <= ATTEMPTS.max ? attempts : null;
}

// The saved note is the JSON this template wrote. A value that is missing or unreadable opens as an empty form.
function readSavedValues(metafieldValue: unknown): FormValues {
  if (typeof metafieldValue !== "string") return EMPTY_VALUES;
  let saved: unknown;
  try {
    saved = JSON.parse(metafieldValue);
  } catch {
    return EMPTY_VALUES;
  }
  const method = readField(saved, "method");
  const attempts = readField(saved, "attempts");
  return {
    subject: readString(saved, "subject"),
    method: isContactMethod(method) ? method : null,
    email: readString(saved, "email"),
    attempts: typeof attempts === "number" ? String(attempts) : EMPTY_VALUES.attempts,
    followUpOn: readString(saved, "followUpOn"),
    note: readString(saved, "note"),
  };
}

function validateForm(values: FormValues, today: string): FieldErrors {
  const { i18n } = shopify;
  const errors: FieldErrors = {};
  const subject = values.subject.trim();
  const email = values.email.trim();
  const note = values.note.trim();
  if (subject === "") errors.subject = i18n.translate("error_subject_empty");
  else if (subject.length > SUBJECT_MAX_LENGTH) errors.subject = i18n.translate("error_subject_long", { max: SUBJECT_MAX_LENGTH, length: subject.length });
  if (values.method === null) errors.method = i18n.translate("error_method_missing");
  if (email === "" && values.method === "email") errors.email = i18n.translate("error_email_missing");
  else if (email !== "" && !EMAIL_PATTERN.test(email)) errors.email = i18n.translate("error_email_invalid");
  if (readAttempts(values.attempts) === null) errors.attempts = i18n.translate("error_attempts_invalid", { min: ATTEMPTS.min, max: ATTEMPTS.max });
  if (values.followUpOn === "") errors.followUpOn = i18n.translate("error_date_missing");
  else if (values.followUpOn < today) errors.followUpOn = i18n.translate("error_date_past");
  if (note === "") errors.note = i18n.translate("error_note_empty");
  else if (note.length > NOTE_MAX_LENGTH) errors.note = i18n.translate("error_note_long", { max: NOTE_MAX_LENGTH, length: note.length });
  return errors;
}

// The limit, until the text is near it. Then the characters left, which is what staff need to know.
// Text over the limit (a saved note from another tool) keeps the limit: its error says by how much.
function describeLimit(detailsKey: string, length: number, max: number): string {
  const { i18n } = shopify;
  const remaining = max - length;
  const isNearLimit = remaining >= 0 && remaining <= max * NEAR_LIMIT_SHARE;
  return isNearLimit ? i18n.translate("characters_left", { count: remaining }) : i18n.translate(detailsKey, { max });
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

// An HTTP error page is not JSON. The status then tells what went wrong, so a body that cannot be read is not an error here.
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

async function sendToAdmin(query: string, variables: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(DIRECT_API_URL, { method: "POST", body: JSON.stringify({ query, variables }) });
  const payload = await readJson(response);
  const errorMessages = joinMessages(readField(payload, "errors"));
  if (errorMessages !== null) throw new AdminRequestError(errorMessages);
  if (!response.ok) throw new AdminRequestError(shopify.i18n.translate("reason_server"));
  if (!isRecord(payload)) throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  return payload.data;
}

function requestAdmin(query: string, variables: Record<string, unknown>): Promise<unknown> {
  return withTimeout(sendToAdmin(query, variables));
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
  return { name, values: readSavedValues(readField(metafield, "value")), noteDigest: readDigest(metafield) };
}

async function loadCustomer(customerId: number): Promise<Customer> {
  const data = await requestAdmin(CONTACT_NOTE_QUERY, { id: toCustomerGid(customerId), namespace: NOTE_METAFIELD.namespace, key: NOTE_METAFIELD.key });
  return readCustomer(data);
}

function toSavedNote(values: FormValues) {
  return {
    subject: values.subject.trim(),
    method: values.method,
    email: values.email.trim(),
    attempts: readAttempts(values.attempts),
    followUpOn: values.followUpOn,
    note: values.note.trim(),
  };
}

// A request that timed out can still reach Shopify later. Its digest is old by then, so it cannot replace a newer note.
// Returns the digest of the note it saved.
async function saveContactNote(customerId: number, values: FormValues, noteDigest: string | null): Promise<string | null> {
  const metafield = { ownerId: toCustomerGid(customerId), ...NOTE_METAFIELD, value: JSON.stringify(toSavedNote(values)), compareDigest: noteDigest };
  const data = await requestAdmin(SAVE_CONTACT_NOTE_MUTATION, { metafields: [metafield] });
  const answer = readField(data, "metafieldsSet");
  const userErrors = readField(answer, "userErrors");
  if (!Array.isArray(userErrors)) throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  if (userErrors.some((userError) => readField(userError, "code") === STALE_CODE)) throw new NoteChangedError();
  const refusal = joinMessages(userErrors);
  if (refusal !== null) throw new AdminRequestError(refusal);
  const savedMetafields = readField(answer, "metafields");
  return readDigest(Array.isArray(savedMetafields) ? savedMetafields[0] : undefined);
}

function describeFailure(error: unknown): string {
  if (error instanceof AdminRequestError) return error.message;
  // fetch rejects with a TypeError when the request never reached Shopify.
  return shopify.i18n.translate(error instanceof TypeError ? "reason_connection" : "reason_unexpected");
}

// The cart's customer, read once when the screen opens. The home screen gives this modal no customer of its own.
function readCartCustomerId(): number | undefined {
  return shopify.cart.current.value.customer?.id;
}

function useIsConnected(): boolean {
  const [isConnected, setIsConnected] = useState(shopify.connectivity.current.value.internetConnected === "Connected");
  useEffect(() => shopify.connectivity.current.subscribe((state) => setIsConnected(state.internetConnected === "Connected")), []);
  return isConnected;
}

// Loads once. It waits for the connection, and tries again when `attempt` changes because staff tapped Try again.
// After the customer has loaded, a dropped connection must not load again, or the form would be replaced.
function useCustomerLoad(customerId: number | undefined, isConnected: boolean, attempt: number): LoadState {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const isLoaded = loadState.status === "ready";

  useEffect(() => {
    if (customerId === undefined || !isConnected || isLoaded) return undefined;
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
  }, [customerId, isConnected, isLoaded, attempt]);

  return loadState;
}

function useContactSave(customerId: number, customer: Customer) {
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [noteDigest, setNoteDigest] = useState(customer.noteDigest);

  // Reads the digest of the note that is there now, so staff can replace it on purpose with their next save.
  async function acceptChangedNote(): Promise<SaveFailure> {
    try {
      const latest = await loadCustomer(customerId);
      setNoteDigest(latest.noteDigest);
      return { status: "changed" };
    } catch (error) {
      return { status: "failed", reason: describeFailure(error) };
    }
  }

  async function save(values: FormValues) {
    if (isSaving) return;
    setIsSaving(true);
    setFailure(null);
    try {
      setNoteDigest(await saveContactNote(customerId, values, noteDigest));
      shopify.toast.show(shopify.i18n.translate("toast_saved", { name: customer.name }));
    } catch (error) {
      setFailure(error instanceof NoteChangedError ? await acceptChangedNote() : { status: "failed", reason: describeFailure(error) });
    } finally {
      setIsSaving(false);
    }
  }

  return { isSaving, failure, save, clearFailure: () => setFailure(null) };
}

function PageShell({ isSaving, canSave, onSave, children }: { isSaving: boolean; canSave: boolean; onSave?: () => void; children: ComponentChildren }) {
  const { i18n } = shopify;
  return (
    <s-page heading={i18n.translate("modal_heading")}>
      <s-button slot="secondary-actions" variant="primary" loading={isSaving} disabled={!canSave} onClick={onSave}>
        {i18n.translate("save_button")}
      </s-button>
      <s-scroll-box>
        <s-box padding="base">{children}</s-box>
      </s-scroll-box>
    </s-page>
  );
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

function NoCustomerView() {
  const { i18n } = shopify;
  return (
    <s-empty-state heading={i18n.translate("no_customer_heading")} subheading={i18n.translate("no_customer_body")}>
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

// A choice list and a stepper have no error property of their own, so their error is a line of critical text.
function FieldError({ message }: { message: string | undefined }) {
  return message === undefined ? null : <s-text tone="critical" type="small">{message}</s-text>;
}

// One banner at a time. Being offline matters most, then a save that did not finish, then fields to fix.
function FormBanner({ isConnected, failure, invalidFieldCount }: { isConnected: boolean; failure: SaveFailure | null; invalidFieldCount: number }) {
  const { i18n } = shopify;
  if (!isConnected) {
    return (
      <s-banner tone="warning" heading={i18n.translate("offline_heading")}>
        {i18n.translate("offline_banner_body")}
      </s-banner>
    );
  }
  if (failure?.status === "changed") {
    return (
      <s-banner tone="warning" heading={i18n.translate("note_changed_heading")}>
        {i18n.translate("note_changed_body")}
      </s-banner>
    );
  }
  if (failure?.status === "failed") {
    return (
      <s-banner tone="critical" heading={i18n.translate("save_failed_heading")}>
        {i18n.translate("save_failed_body", { reason: failure.reason })}
      </s-banner>
    );
  }
  if (invalidFieldCount === 0) return null;
  return (
    <s-banner tone="critical" heading={i18n.translate("invalid_heading", { count: invalidFieldCount })}>
      {i18n.translate("invalid_body")}
    </s-banner>
  );
}

function ContactForm({ customerId, customer, isConnected }: { customerId: number; customer: Customer; isConnected: boolean }) {
  const { i18n } = shopify;
  const [values, setValues] = useState(customer.values);
  // A field shows its error after staff leave it, and every field shows its error once they tap Save.
  // Errors are worked out from the values on every render, so a fixed field loses its error at once.
  const [leftFields, setLeftFields] = useState<readonly FieldName[]>([]);
  const [hasTriedToSave, setHasTriedToSave] = useState(false);
  const contactSave = useContactSave(customerId, customer);

  const errors = validateForm(values, toDateText(new Date()));
  const invalidFieldCount = Object.keys(errors).length;
  const errorOf = (field: FieldName): string | undefined => (hasTriedToSave || leftFields.includes(field) ? errors[field] : undefined);

  // Two events can land before the next render, such as input then change, so each update builds on the latest state.
  function change<Field extends FieldName>(field: Field, value: FormValues[Field]) {
    setValues((latest) => ({ ...latest, [field]: value }));
  }

  function leave(field: FieldName) {
    setLeftFields((latest) => (latest.includes(field) ? latest : [...latest, field]));
  }

  async function handleSave() {
    setHasTriedToSave(true);
    if (invalidFieldCount > 0) {
      contactSave.clearFailure();
      return;
    }
    await contactSave.save(values);
  }

  return (
    <PageShell isSaving={contactSave.isSaving} canSave={isConnected && !contactSave.isSaving} onSave={handleSave}>
      <s-stack gap="base">
        <FormBanner isConnected={isConnected} failure={contactSave.failure} invalidFieldCount={hasTriedToSave ? invalidFieldCount : 0} />
        <s-text>{i18n.translate("customer_line", { name: customer.name })}</s-text>
        <s-text-field
          label={i18n.translate("subject_label")}
          details={describeLimit("subject_details", values.subject.length, SUBJECT_MAX_LENGTH)}
          error={errorOf("subject")}
          required
          maxLength={SUBJECT_MAX_LENGTH}
          value={values.subject}
          onInput={(event) => change("subject", event.currentTarget.value ?? "")}
          onBlur={() => leave("subject")}
        />
        <s-section heading={i18n.translate("method_heading")}>
          <s-choice-list values={values.method === null ? [] : [values.method]} onChange={(event) => change("method", readChosenMethod(event.currentTarget.values))}>
            {CONTACT_METHODS.map((method) => (
              <s-choice key={method} value={method}>
                {i18n.translate(`method_${method}`)}
              </s-choice>
            ))}
          </s-choice-list>
          <FieldError message={errorOf("method")} />
        </s-section>
        <s-email-field
          label={i18n.translate("email_label")}
          details={i18n.translate("email_details")}
          error={errorOf("email")}
          maxLength={EMAIL_MAX_LENGTH}
          value={values.email}
          onInput={(event) => change("email", event.currentTarget.value ?? "")}
          onBlur={() => leave("email")}
        />
        <s-stack gap="small">
          <s-text type="strong">{i18n.translate("attempts_label")}</s-text>
          <s-number-field
            controls="stepper"
            min={ATTEMPTS.min}
            max={ATTEMPTS.max}
            value={values.attempts}
            onInput={(event) => change("attempts", event.currentTarget.value ?? "")}
            onChange={(event) => change("attempts", event.currentTarget.value ?? "")}
          />
          <s-text color="subdued" type="small">{i18n.translate("attempts_details", { min: ATTEMPTS.min, max: ATTEMPTS.max })}</s-text>
          <FieldError message={errorOf("attempts")} />
        </s-stack>
        <s-date-field
          label={i18n.translate("follow_up_label")}
          details={i18n.translate("follow_up_details")}
          error={errorOf("followUpOn")}
          value={values.followUpOn}
          onInput={(event) => change("followUpOn", event.currentTarget.value ?? "")}
          onChange={(event) => {
            change("followUpOn", event.currentTarget.value ?? "");
            leave("followUpOn");
          }}
          onBlur={() => leave("followUpOn")}
        />
        <s-text-area
          label={i18n.translate("note_label")}
          details={describeLimit("note_details", values.note.length, NOTE_MAX_LENGTH)}
          error={errorOf("note")}
          required
          rows={4}
          maxLength={NOTE_MAX_LENGTH}
          value={values.note}
          onInput={(event) => change("note", event.currentTarget.value ?? "")}
          onBlur={() => leave("note")}
        />
      </s-stack>
    </PageShell>
  );
}

function readChosenMethod(values: readonly string[] | undefined): ContactMethod | null {
  const [chosen] = values ?? [];
  return isContactMethod(chosen) ? chosen : null;
}

function Extension() {
  const isConnected = useIsConnected();
  const [customerId] = useState(readCartCustomerId);
  const [attempt, setAttempt] = useState(0);
  const loadState = useCustomerLoad(customerId, isConnected, attempt);

  if (customerId !== undefined && loadState.status === "ready") return <ContactForm customerId={customerId} customer={loadState.customer} isConnected={isConnected} />;

  function renderStatus() {
    if (customerId === undefined) return <NoCustomerView />;
    if (!isConnected) return <OfflineView />;
    if (loadState.status === "failed") return <LoadFailedView reason={loadState.reason} onRetry={() => setAttempt(attempt + 1)} />;
    return <LoadingView />;
  }

  return (
    <PageShell isSaving={false} canSave={false}>
      {renderStatus()}
    </PageShell>
  );
}
