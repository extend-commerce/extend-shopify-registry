// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import { createMetafieldServer, type MetafieldServer } from "@/tests/fixtures/metafield-server";

import type { FetchStandInSettings, GraphqlFixture } from "../apis/fetch-stand-in";
import type { StandInHostEvents } from "../apis/stand-in-settings";
import { definePosElements } from "../elements/define-pos-elements";
import { createPreviewSession, type PreviewSession } from "../runtime/preview-session";
import { POS_FORM_MODAL_SCENARIO } from "./pos-form-modal-scenario";
import { resolveScenarioRun, type ResolvedScenarioRun } from "./pos-scenario";

// The global setup bundles every template with the real build script. These tests run the unmodified FormModal.tsx
// bundle against the scenario's stand-ins, and work it the way staff do: type, leave a field, tap.
const entryBaseUrl = new URL("../pos-form-modal/", inject("posFixtureBundleUrl")).href;
const [FORM_TARGET] = POS_FORM_MODAL_SCENARIO.targets;
const REQUEST_TIMEOUT_MS = 10_000;

let session: PreviewSession | undefined;

beforeAll(() => definePosElements());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
});

interface StartOptions {
  /** Answers that replace the state's own, by operation name. */
  fixtures?: Record<string, GraphqlFixture>;
  fetch?: Partial<FetchStandInSettings>;
}

interface Started {
  mount: HTMLElement;
  hostEvents: StandInHostEvents;
  /** What the fetch stand-in answers. A test changes it to change what the next request gets. */
  fixtures: Record<string, GraphqlFixture>;
  /** What the fetch stand-in does. A test changes it to change what the next request gets. */
  fetchSettings: FetchStandInSettings;
  /** The GraphQL operation names the form has sent, in order. */
  readOperations(): string[];
  /** The variables of the last operation with this name. */
  readVariablesOf(operationName: string): unknown;
}

type Field = HTMLElement & { value: string; error?: string; details?: string };

function readRequestBody(init: RequestInit | undefined): { query: string; variables: unknown } {
  const body: unknown = JSON.parse(String(init?.body));
  if (typeof body !== "object" || body === null) throw new Error("The request body is not an object");
  return { query: String(Reflect.get(body, "query")), variables: Reflect.get(body, "variables") };
}

function readScenarioAnswer(operationName: string): GraphqlFixture {
  const answer = POS_FORM_MODAL_SCENARIO.graphql[operationName];
  if (!answer) throw new Error(`The scenario has no answer for ${operationName}`);
  return answer;
}

function readOperationName(query: string): string {
  return /(?:query|mutation)\s+(\w+)/.exec(query)?.[1] ?? "";
}

async function startForm(stateKey: string, { fixtures = {}, fetch = {} }: StartOptions = {}): Promise<Started> {
  const hostEvents: StandInHostEvents = { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
  const resolved = resolveScenarioRun(POS_FORM_MODAL_SCENARIO, stateKey, "ipad");
  const answers: Record<string, GraphqlFixture> = { ...resolved.fetch.graphql, ...fixtures };
  const fetchSettings: FetchStandInSettings = { ...resolved.fetch, ...fetch, graphql: answers };
  const run: ResolvedScenarioRun = { ...resolved, fetch: fetchSettings };
  session = createPreviewSession({
    scope: window,
    run,
    hostEvents,
    entryBaseUrl,
    loadModule: (url) => import(/* @vite-ignore */ url),
    onRunError: (error) => {
      throw error;
    },
  });
  const fetchSpy = vi.spyOn(window, "fetch");
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(FORM_TARGET, mount);
  const readCalls = () => fetchSpy.mock.calls.map(([, init]) => readRequestBody(init));
  return {
    mount,
    hostEvents,
    fixtures: answers,
    fetchSettings,
    readOperations: () => readCalls().map((call) => readOperationName(call.query)),
    readVariablesOf: (operationName) => readCalls().filter((call) => readOperationName(call.query) === operationName).at(-1)?.variables,
  };
}

function readField(mount: ParentNode, selector: string): Field {
  const field = mount.querySelector<Field>(selector);
  if (!field) throw new Error(`No ${selector} on the screen`);
  return field;
}

function readControl(field: HTMLElement): HTMLInputElement | HTMLTextAreaElement {
  const control = field.shadowRoot?.querySelector<HTMLInputElement | HTMLTextAreaElement>(".control");
  if (!control) throw new Error(`No control in <${field.localName}>`);
  return control;
}

function typeInto(field: HTMLElement, text: string): void {
  const control = readControl(field);
  control.value = text;
  control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
}

function leaveField(field: HTMLElement): void {
  readControl(field).dispatchEvent(new Event("blur", { composed: true }));
}

function pickDate(field: HTMLElement, date: string): void {
  Object.assign(field, { value: date });
  field.dispatchEvent(new Event("input"));
  field.dispatchEvent(new Event("change"));
}

function chooseMethod(mount: ParentNode, label: string): void {
  const choice = [...mount.querySelectorAll<HTMLElement>("s-choice")].find((candidate) => candidate.textContent?.trim() === label);
  if (!choice) throw new Error(`No choice says ${label}`);
  choice.click();
}

function readSaveButton(mount: ParentNode): HTMLElement {
  const button = mount.querySelector<HTMLElement>("s-page > s-button[slot=secondary-actions]");
  if (!button) throw new Error("No Save button");
  return button;
}

function readBanner(mount: ParentNode): { tone: string; heading: string; text: string } | null {
  const banner = mount.querySelector("s-banner");
  if (!banner) return null;
  return { tone: String(Reflect.get(banner, "tone")), heading: String(Reflect.get(banner, "heading")), text: banner.textContent?.trim() ?? "" };
}

function readErrors(mount: ParentNode): Record<string, string | undefined> {
  return {
    subject: readField(mount, "s-text-field").error || undefined,
    email: readField(mount, "s-email-field").error || undefined,
    followUpOn: readField(mount, "s-date-field").error || undefined,
    note: readField(mount, "s-text-area").error || undefined,
    // The choice list and the stepper have no error property, so their error is the critical text.
    lines:
      [...mount.querySelectorAll("s-text")]
        .filter((line) => Reflect.get(line, "tone") === "critical")
        .map((line) => line.textContent?.trim() ?? "")
        .join("|") || undefined,
  };
}

function readTexts(mount: ParentNode): string[] {
  return [...mount.querySelectorAll("s-text")].map((element) => element.textContent?.trim() ?? "");
}

async function waitForForm(mount: ParentNode): Promise<void> {
  await vi.waitFor(() => expect(mount.querySelector("s-text-field")).not.toBeNull());
}

function tapSave(mount: ParentNode): void {
  readSaveButton(mount).click();
}

interface ConnectivitySignal {
  value: unknown;
}

function isConnectivitySignal(candidate: unknown): candidate is ConnectivitySignal {
  return typeof candidate === "object" && candidate !== null && "value" in candidate;
}

function setConnection(isConnected: boolean): void {
  const signal: unknown = Reflect.get(Reflect.get(Reflect.get(window, "shopify"), "connectivity"), "current");
  if (!isConnectivitySignal(signal)) throw new Error("The stand-in has no connectivity signal");
  signal.value = { internetConnected: isConnected ? "Connected" : "Disconnected" };
}

/** A note staff could save as it stands: a subject, a method, a date and the note. */
async function fillValidNote(mount: ParentNode): Promise<void> {
  typeInto(readField(mount, "s-text-field"), "Prefers calls after 5 pm");
  chooseMethod(mount, "Phone call");
  pickDate(readField(mount, "s-date-field"), "2099-01-15");
  typeInto(readField(mount, "s-text-area"), "Asked for a call about the autumn order.");
  await vi.waitFor(() => expect(readField(mount, "s-text-area").value).toBe("Asked for a call about the autumn order."));
}

describe("opening the form", () => {
  it("asks Shopify for the cart's customer by global id, and says who the note is for", async () => {
    const { mount, readOperations, readVariablesOf } = await startForm("empty");
    await waitForForm(mount);

    expect(readOperations()).toEqual(["ContactNote"]);
    expect(readVariablesOf("ContactNote")).toEqual({ id: "gid://shopify/Customer/1001", namespace: "custom", key: "contact_note" });
    expect(readTexts(mount)).toContain("Note for Jordan Rivera");
  });

  it("opens an empty form with no error showing, and Save on", async () => {
    const { mount } = await startForm("empty");
    await waitForForm(mount);

    expect(readErrors(mount)).toEqual({ subject: undefined, email: undefined, followUpOn: undefined, note: undefined, lines: undefined });
    expect(readBanner(mount)).toBeNull();
    expect(readSaveButton(mount)).toHaveProperty("disabled", false);
    expect(readField(mount, "s-number-field").value).toBe("3");
  });

  it("opens with the note the customer already has, so a second visit edits it", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);

    expect(readField(mount, "s-text-field").value).toBe("Prefers calls after 5 pm");
    expect(readField(mount, "s-choice-list")).toHaveProperty("values", ["phone"]);
    expect(readField(mount, "s-number-field").value).toBe("2");
    expect(readField(mount, "s-text-area").value).toContain("autumn order");
    expect(readField(mount, "s-date-field").value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("opens empty when the saved value is not JSON", async () => {
    const unreadable: GraphqlFixture = { data: { customer: { displayName: "Jordan Rivera", metafield: { value: "not json", compareDigest: "digest-1" } } } };
    const { mount } = await startForm("filled", { fixtures: { ContactNote: unreadable } });
    await waitForForm(mount);

    expect(readField(mount, "s-text-field").value).toBe("");
    expect(readField(mount, "s-choice-list")).toHaveProperty("values", []);
  });

  it("says there is no customer, and shows no form, when the cart has none", async () => {
    const { mount, readOperations } = await startForm("no-customer");

    await vi.waitFor(() => expect(mount.querySelector("s-empty-state")).toHaveProperty("heading", "No customer in the cart"));
    expect(mount.querySelector("s-text-field")).toBeNull();
    expect(readSaveButton(mount)).toHaveProperty("disabled", true);
    expect(readOperations()).toEqual([]);
  });

  it("says it is offline, asks for nothing and loads when the connection returns", async () => {
    const { mount, readOperations, fetchSettings } = await startForm("offline");
    await vi.waitFor(() => expect(mount.querySelector("s-empty-state")).toHaveProperty("heading", "You’re offline"));
    expect(readOperations()).toEqual([]);

    fetchSettings.isOffline = false;
    setConnection(true);

    await waitForForm(mount);
    expect(readOperations()).toEqual(["ContactNote"]);
  });

  it("shows why the load failed, and loads again on Try again", async () => {
    const { mount, fixtures, readOperations } = await startForm("empty", { fixtures: { ContactNote: { errors: [{ message: "Access denied for customer field." }] } } });
    await vi.waitFor(() => expect(mount.querySelector("s-empty-state")).toHaveProperty("heading", "Contact note didn’t load"));
    expect(mount.querySelector("s-empty-state")).toHaveProperty("subheading", "Check the connection and try again. Details: Access denied for customer field.");
    fixtures.ContactNote = readScenarioAnswer("ContactNote");

    const retry = [...mount.querySelectorAll<HTMLElement>("s-button")].find((button) => button.textContent?.trim() === "Try again");
    retry?.click();

    await waitForForm(mount);
    expect(readOperations()).toEqual(["ContactNote", "ContactNote"]);
  });

  it("gives up on a load that never answers after 10 seconds", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await startForm("loading");
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1_000);
    expect(mount.querySelector("s-spinner")).not.toBeNull();

    await vi.advanceTimersByTimeAsync(1_500);

    expect(mount.querySelector("s-empty-state")).toHaveProperty("subheading", "Check the connection and try again. Details: Shopify took too long to answer");
  });
});

describe("when errors show and when they clear", () => {
  it("shows no error on a field staff have not left, even when it is empty", async () => {
    const { mount } = await startForm("empty");
    await waitForForm(mount);

    typeInto(readField(mount, "s-text-area"), "A note");

    await vi.waitFor(() => expect(readField(mount, "s-text-area").value).toBe("A note"));
    expect(readErrors(mount).subject).toBeUndefined();
  });

  it("keeps what was typed in two fields when both change before the screen redraws", async () => {
    const { mount } = await startForm("empty");
    await waitForForm(mount);

    typeInto(readField(mount, "s-text-field"), "Prefers calls");
    typeInto(readField(mount, "s-text-area"), "A note");

    await vi.waitFor(() => expect(readField(mount, "s-text-area").value).toBe("A note"));
    expect(readField(mount, "s-text-field").value).toBe("Prefers calls");
  });

  it("shows a field's error when staff leave it, and clears it on the keystroke that fixes it", async () => {
    const { mount } = await startForm("empty");
    await waitForForm(mount);
    const subject = readField(mount, "s-text-field");

    leaveField(subject);
    await vi.waitFor(() => expect(readErrors(mount).subject).toBe("Enter a subject, for example Prefers calls after 5 pm"));
    typeInto(subject, "Prefers calls");
    await vi.waitFor(() => expect(readErrors(mount).subject).toBeUndefined());
    typeInto(subject, "");

    await vi.waitFor(() => expect(readErrors(mount).subject).toBe("Enter a subject, for example Prefers calls after 5 pm"));
  });

  it("sends nothing when Save is tapped on an empty form, and shows every error with a banner that counts them", async () => {
    const { mount, readOperations } = await startForm("errors");
    await waitForForm(mount);

    tapSave(mount);

    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Fix 4 fields before saving"));
    expect(readBanner(mount)?.tone).toBe("critical");
    expect(readErrors(mount)).toEqual({
      subject: "Enter a subject, for example Prefers calls after 5 pm",
      email: undefined,
      followUpOn: "Pick the date to follow up",
      note: "Write the note, for example Asked for a call about the autumn order",
      lines: "Choose how the customer prefers to be contacted",
    });
    expect(readOperations()).toEqual(["ContactNote"]);
  });

  it("counts one field in the singular, and drops the banner when the last error is fixed", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);
    typeInto(readField(mount, "s-text-field"), "");
    tapSave(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Fix 1 field before saving"));

    typeInto(readField(mount, "s-text-field"), "Prefers calls");

    await vi.waitFor(() => expect(readBanner(mount)).toBeNull());
  });

  it("asks for an email address only when the customer prefers email, and says how to write one", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);
    chooseMethod(mount, "Email");
    tapSave(mount);

    await vi.waitFor(() => expect(readErrors(mount).email).toBe("Enter an email address, because the customer prefers email"));
    typeInto(readField(mount, "s-email-field"), "jordan@");
    await vi.waitFor(() => expect(readErrors(mount).email).toBe("Enter an email address like name@example.com"));
    typeInto(readField(mount, "s-email-field"), "jordan@example.com");
    await vi.waitFor(() => expect(readErrors(mount).email).toBeUndefined());
    chooseMethod(mount, "Phone call");
    typeInto(readField(mount, "s-email-field"), "");

    await vi.waitFor(() => expect(readField(mount, "s-email-field").value).toBe(""));
    expect(readErrors(mount).email).toBeUndefined();
  });

  it("refuses a follow-up date in the past, and says what to pick", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);

    pickDate(readField(mount, "s-date-field"), "2020-01-01");

    await vi.waitFor(() => expect(readErrors(mount).followUpOn).toBe("Pick today or a later date"));
  });

  it("accepts today as a follow-up date", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    pickDate(readField(mount, "s-date-field"), today);

    await vi.waitFor(() => expect(readField(mount, "s-date-field").value).toBe(today));
    expect(readErrors(mount).followUpOn).toBeUndefined();
  });

  it("stores the date when the picker only sends a change event", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);
    const dateField = readField(mount, "s-date-field");

    Object.assign(dateField, { value: "2020-01-01" });
    dateField.dispatchEvent(new Event("change"));

    await vi.waitFor(() => expect(readErrors(mount).followUpOn).toBe("Pick today or a later date"));
  });

  it("tells staff how much they are over a limit when a saved note is longer than the form takes", async () => {
    const { mount } = await startForm("worst-case");
    await waitForForm(mount);

    tapSave(mount);

    await vi.waitFor(() => expect(readErrors(mount).subject).toMatch(/^Shorten the subject to 60 characters or fewer\. It has \d+\.$/));
    expect(readErrors(mount).note).toMatch(/^Shorten the note to 500 characters or fewer\. It has \d+\.$/);
    expect(readBanner(mount)?.heading).toBe("Fix 2 fields before saving");
  });

  it("shows the limit in the details, then the characters left near it", async () => {
    const { mount } = await startForm("empty");
    await waitForForm(mount);
    const subject = readField(mount, "s-text-field");
    expect(subject.details).toBe("Up to 60 characters. Say what the note is about.");

    typeInto(subject, "x".repeat(48));
    await vi.waitFor(() => expect(subject.details).toBe("12 characters left"));
    typeInto(subject, "x".repeat(59));
    await vi.waitFor(() => expect(subject.details).toBe("1 character left"));
    typeInto(subject, "x".repeat(60));
    await vi.waitFor(() => expect(subject.details).toBe("0 characters left"));
    typeInto(subject, "x".repeat(20));

    await vi.waitFor(() => expect(subject.details).toBe("Up to 60 characters. Say what the note is about."));
  });
});

/** Opens the form on a customer whose note Shopify holds, with Shopify's check that a save is based on the latest note. */
async function startFormOnServer(value: string | null): Promise<Started & { server: MetafieldServer }> {
  const server = createMetafieldServer({ loadQuery: "ContactNote", saveMutation: "SaveContactNote", customerName: "Jordan Rivera", value });
  const started = await startForm("loading");
  session?.stopTarget(started.mount);
  for (const operation of Object.keys(started.fixtures)) delete started.fixtures[operation];
  started.fetchSettings.server = server.answer;
  await session?.runTarget(FORM_TARGET, started.mount);
  await waitForForm(started.mount);
  return { ...started, server };
}

function readStoredSubject(server: MetafieldServer): unknown {
  return Reflect.get(JSON.parse(server.readValue() ?? "{}"), "subject");
}

describe("a note that changed after the form opened", () => {
  it("does not replace it unseen: says so and keeps what staff typed, then replaces it when they save again", async () => {
    const { mount, hostEvents, server } = await startFormOnServer(null);
    await fillValidNote(mount);
    server.changeElsewhere(JSON.stringify({ subject: "Saved on another device" }));

    tapSave(mount);

    await vi.waitFor(() => expect(readBanner(mount)).toMatchObject({ tone: "warning", heading: "This note changed after you opened it" }));
    expect(readStoredSubject(server)).toBe("Saved on another device");
    expect(readField(mount, "s-text-field").value).toBe("Prefers calls after 5 pm");
    expect(hostEvents.showToast).not.toHaveBeenCalled();

    await vi.waitFor(() => expect(readSaveButton(mount)).toHaveProperty("disabled", false));
    tapSave(mount);
    await vi.waitFor(() => expect(hostEvents.showToast).toHaveBeenCalledWith("Contact note saved for Jordan Rivera"));
    expect(readStoredSubject(server)).toBe("Prefers calls after 5 pm");
    expect(readBanner(mount)).toBeNull();
  });

  it("saves twice in a row from the same screen, because each save brings the digest for the next one", async () => {
    const { mount, hostEvents, server } = await startFormOnServer(null);
    await fillValidNote(mount);
    tapSave(mount);
    await vi.waitFor(() => expect(hostEvents.showToast).toHaveBeenCalledTimes(1));

    typeInto(readField(mount, "s-text-field"), "A second subject");
    await vi.waitFor(() => expect(readSaveButton(mount)).toHaveProperty("disabled", false));
    tapSave(mount);

    await vi.waitFor(() => expect(hostEvents.showToast).toHaveBeenCalledTimes(2));
    expect(readStoredSubject(server)).toBe("A second subject");
  });
});

describe("saving", () => {
  it("sends the note as one JSON metafield on the customer, then toasts the customer's name and stays on the form", async () => {
    const { mount, hostEvents, readOperations, readVariablesOf } = await startForm("empty");
    await waitForForm(mount);
    await fillValidNote(mount);
    typeInto(readField(mount, "s-email-field"), "jordan@example.com");
    readField(mount, "s-number-field").shadowRoot?.querySelector<HTMLElement>(".increase")?.click();
    await vi.waitFor(() => expect(readField(mount, "s-number-field").value).toBe("4"));

    tapSave(mount);

    await vi.waitFor(() => expect(hostEvents.showToast).toHaveBeenCalledWith("Contact note saved for Jordan Rivera"));
    expect(readOperations()).toEqual(["ContactNote", "SaveContactNote"]);
    const variables = readVariablesOf("SaveContactNote");
    expect(variables).toMatchObject({ metafields: [{ ownerId: "gid://shopify/Customer/1001", namespace: "custom", key: "contact_note", type: "json" }] });
    const [metafield] = Reflect.get(variables as object, "metafields") as { value: string }[];
    expect(JSON.parse(metafield?.value ?? "")).toEqual({
      subject: "Prefers calls after 5 pm",
      method: "phone",
      email: "jordan@example.com",
      attempts: 4,
      followUpOn: "2099-01-15",
      note: "Asked for a call about the autumn order.",
    });
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    expect(readField(mount, "s-text-field").value).toBe("Prefers calls after 5 pm");
    expect(readBanner(mount)).toBeNull();
  });

  it("shows loading on Save while the request runs, so a second tap cannot send it twice", async () => {
    const { mount, hostEvents, readOperations } = await startForm("saving");
    await waitForForm(mount);

    tapSave(mount);

    await vi.waitFor(() => expect(readSaveButton(mount)).toHaveProperty("loading", true));
    expect(readSaveButton(mount)).toHaveProperty("disabled", true);
    tapSave(mount);
    await vi.waitFor(() => expect(hostEvents.showToast).toHaveBeenCalled(), { timeout: 6_000 });
    expect(readOperations().filter((name) => name === "SaveContactNote")).toHaveLength(1);
    expect(readSaveButton(mount)).toHaveProperty("loading", false);
  });

  it("treats userErrors as a failure: says so, keeps every typed value and shows no toast", async () => {
    const { mount, hostEvents } = await startForm("failed");
    await waitForForm(mount);
    typeInto(readField(mount, "s-text-field"), "A new subject");
    await vi.waitFor(() => expect(readField(mount, "s-text-field").value).toBe("A new subject"));

    tapSave(mount);

    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Contact note save didn’t finish"));
    expect(readBanner(mount)).toMatchObject({ tone: "critical" });
    expect(readBanner(mount)?.text).toContain("Details: The metafield value is not valid JSON.");
    expect(readField(mount, "s-text-field").value).toBe("A new subject");
    expect(readSaveButton(mount)).toHaveProperty("loading", false);
    expect(readSaveButton(mount)).toHaveProperty("disabled", false);
    expect(hostEvents.showToast).not.toHaveBeenCalled();
  });

  it("clears the banner when staff save again, and saves what they typed", async () => {
    const { mount, hostEvents, fixtures } = await startForm("failed");
    await waitForForm(mount);
    tapSave(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Contact note save didn’t finish"));
    fixtures.SaveContactNote = { data: { metafieldsSet: { metafields: [{ compareDigest: "digest-2" }], userErrors: [] } } };

    tapSave(mount);

    await vi.waitFor(() => expect(hostEvents.showToast).toHaveBeenCalledWith("Contact note saved for Jordan Rivera"));
    expect(readBanner(mount)).toBeNull();
  });

  it("shows the message of a GraphQL error on the request", async () => {
    const { mount } = await startForm("denied");
    await waitForForm(mount);

    tapSave(mount);

    await vi.waitFor(() => expect(readBanner(mount)?.text).toContain("Details: Access denied for metafieldsSet field. Required access: write_customers access scope."));
  });

  it("says the server returned an error when the answer is an HTTP error page with no JSON", async () => {
    const { mount, hostEvents } = await startForm("filled");
    await waitForForm(mount);
    window.fetch = () => Promise.resolve(new Response("<html>Bad gateway</html>", { status: 502 }));

    tapSave(mount);

    await vi.waitFor(() => expect(readBanner(mount)?.text).toContain("Details: Shopify’s server returned an error"));
    expect(hostEvents.showToast).not.toHaveBeenCalled();
  });

  it("shows the message of a GraphQL error that comes with an HTTP error status", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);
    window.fetch = () => Promise.resolve(new Response(JSON.stringify({ errors: [{ message: "Throttled" }] }), { status: 429 }));

    tapSave(mount);

    await vi.waitFor(() => expect(readBanner(mount)?.text).toContain("Details: Throttled"));
  });

  it("says the connection dropped when the request never reaches Shopify", async () => {
    const { mount } = await startForm("filled");
    await waitForForm(mount);
    window.fetch = () => Promise.reject(new TypeError("Failed to fetch"));

    tapSave(mount);

    await vi.waitFor(() => expect(readBanner(mount)?.text).toContain("Details: The connection dropped"));
  });

  it("says the save did not finish after 10 seconds without an answer, keeps the values and lets staff try again", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await startForm("filled", { fixtures: { SaveContactNote: { ...readScenarioAnswer("SaveContactNote"), delayMs: 5 * REQUEST_TIMEOUT_MS } } });
    await vi.advanceTimersByTimeAsync(0);
    await waitForForm(mount);
    tapSave(mount);
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1_000);
    expect(readBanner(mount)).toBeNull();
    expect(readSaveButton(mount)).toHaveProperty("loading", true);

    await vi.advanceTimersByTimeAsync(1_500);

    expect(readBanner(mount)?.text).toContain("Details: Shopify took too long to answer");
    expect(readBanner(mount)?.heading).toBe("Contact note save didn’t finish");
    expect(readSaveButton(mount)).toHaveProperty("loading", false);
    expect(readField(mount, "s-text-field").value).toBe("Prefers calls after 5 pm");
  });
});

describe("losing the connection with the form open", () => {
  it("keeps every typed value, says what is unavailable and turns Save off, then turns it back on", async () => {
    const { mount, readOperations } = await startForm("empty");
    await waitForForm(mount);
    typeInto(readField(mount, "s-text-field"), "Typed while online");
    await vi.waitFor(() => expect(readField(mount, "s-text-field").value).toBe("Typed while online"));

    setConnection(false);

    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("You’re offline"));
    expect(readBanner(mount)).toMatchObject({ tone: "warning" });
    expect(readBanner(mount)?.text).toContain("Contact notes can’t be saved without a connection.");
    expect(readField(mount, "s-text-field").value).toBe("Typed while online");
    expect(readSaveButton(mount)).toHaveProperty("disabled", true);

    setConnection(true);

    await vi.waitFor(() => expect(readBanner(mount)).toBeNull());
    expect(readField(mount, "s-text-field").value).toBe("Typed while online");
    expect(readSaveButton(mount)).toHaveProperty("disabled", false);
    expect(readOperations()).toEqual(["ContactNote"]);
  });

  it("shows one banner at a time, with being offline first", async () => {
    const { mount } = await startForm("errors");
    await waitForForm(mount);
    tapSave(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Fix 4 fields before saving"));

    setConnection(false);

    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("You’re offline"));
    expect(mount.querySelectorAll("s-banner")).toHaveLength(1);
  });
});
