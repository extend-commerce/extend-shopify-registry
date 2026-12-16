import translations from "@/registry/extend-shopify/pos/pos-form-modal/locales/en.default.json";

import type { GraphqlFixture } from "../apis/fetch-stand-in";
import type { PosScenario, PosScenarioState } from "./pos-scenario";

const CUSTOMER_ID = 1001;
// The query never answers, so the loading view stays until the template's own timeout turns it into the failed view.
const HOLD_LOADING_MS = 10 * 60 * 1000;
const SAVE_DELAY_MS = 4000;
// A follow-up date this far out stays valid for a server that runs for three months without a restart.
const FOLLOW_UP_IN_DAYS = 90;

const LOAD_QUERY = "ContactNote";
const SAVE_MUTATION = "SaveContactNote";

interface SavedNote {
  subject: string;
  method: string;
  email: string;
  attempts: number;
  followUpOn: string;
  note: string;
}

function toDateText(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// The template refuses a follow-up date in the past, so the saved date in the fixtures cannot be a fixed one: it would
// one day be in the past, and the filled state would no longer save. The scenario has to be plain data, because a server
// page hands it to the client, so the date is worked out once, when the module loads.
function dateInDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateText(date);
}

function customerAnswer(displayName: string, note: SavedNote | null): GraphqlFixture {
  return { data: { customer: { displayName, metafield: note === null ? null : { value: JSON.stringify(note), compareDigest: "preview-digest-1" } } } };
}

function createSavedNote(): SavedNote {
  return {
    subject: "Prefers calls after 5 pm",
    method: "phone",
    email: "",
    attempts: 2,
    followUpOn: dateInDays(FOLLOW_UP_IN_DAYS),
    note: "Asked for a call about the autumn order. Leave a voicemail if there is no answer.",
  };
}

const SAVED_ANSWER: GraphqlFixture = { data: { metafieldsSet: { metafields: [{ compareDigest: "preview-digest-2" }], userErrors: [] } } };

// Shopify refuses a change in `userErrors` and answers with HTTP 200.
const REFUSED_ANSWER: GraphqlFixture = {
  data: { metafieldsSet: { metafields: null, userErrors: [{ field: ["metafields", "0", "value"], message: "The metafield value is not valid JSON." }] } },
};

// The stored note changed after the screen loaded it, so the save's digest no longer matches.
const CHANGED_ANSWER: GraphqlFixture = {
  data: { metafieldsSet: { metafields: null, userErrors: [{ field: ["metafields", "0"], message: "The resource has been updated since it was loaded.", code: "STALE_OBJECT" }] } },
};

// A request that fails as a whole, as when the app lacks an access scope, comes back in `errors`.
const DENIED_ANSWER: GraphqlFixture = { errors: [{ message: "Access denied for metafieldsSet field. Required access: write_customers access scope." }] };

const WORST_CASE_NAME = "Alexandria Montgomery-Featherstonehaugh Vandenberghe-Okonkwo the Third";
const WORST_CASE_SUBJECT = "Wants every follow-up to go through the store manager, never the sales floor, and only after the monthly stock count is finished";
const WORST_CASE_EMAIL = "alexandria.montgomery-featherstonehaugh.vandenberghe-okonkwo@very-long-company-domain-name-for-testing.example.com";
const WORST_CASE_NOTE = Array.from({ length: 9 }, () => "The customer asked for a written quote on the full autumn range, split by supplier, with delivery dates for each line.").join(" ");

// The longest wording a translator could ship, so the gallery shows how the labels and details wrap.
const LONG_TRANSLATIONS = {
  ...translations,
  modal_heading: "Contact note for the customer in the cart",
  save_button: "Save the contact note",
  subject_label: "What the note is about, in a few words",
  method_heading: "How the customer prefers to be contacted",
  follow_up_label: "Date to follow up with the customer",
  note_label: "Everything staff should know before the next contact",
};

function createWorstCaseNote(): SavedNote {
  return { subject: WORST_CASE_SUBJECT, method: "email", email: WORST_CASE_EMAIL, attempts: 5, followUpOn: dateInDays(FOLLOW_UP_IN_DAYS), note: WORST_CASE_NOTE };
}

function createStates(): readonly PosScenarioState[] {
  const withoutNote = { [LOAD_QUERY]: customerAnswer("Jordan Rivera", null) };
  return [
    { key: "empty", label: "Empty", overrides: { graphql: withoutNote } },
    { key: "filled", label: "Filled", overrides: {} },
    { key: "errors", label: "Validation errors (tap Save)", overrides: { graphql: withoutNote } },
    { key: "saving", label: "Saving (tap Save)", overrides: { graphql: { [SAVE_MUTATION]: { ...SAVED_ANSWER, delayMs: SAVE_DELAY_MS } } } },
    { key: "saved", label: "Saved (tap Save)", overrides: {} },
    { key: "failed", label: "Save refused (tap Save)", overrides: { graphql: { [SAVE_MUTATION]: REFUSED_ANSWER } } },
    { key: "denied", label: "Save denied (tap Save)", overrides: { graphql: { [SAVE_MUTATION]: DENIED_ANSWER } } },
    { key: "changed", label: "Note changed elsewhere (tap Save)", overrides: { graphql: { [SAVE_MUTATION]: CHANGED_ANSWER } } },
    { key: "loading", label: "Loading", overrides: { graphql: { [LOAD_QUERY]: { ...customerAnswer("Jordan Rivera", null), delayMs: HOLD_LOADING_MS } } } },
    { key: "load-failed", label: "Load fails", overrides: { fetch: { failureMessage: "The customer service is down" } } },
    { key: "offline", label: "Offline", overrides: { connectivity: "Disconnected" } },
    { key: "no-customer", label: "No customer in the cart", overrides: { cart: { lineItems: [] } } },
    {
      key: "worst-case",
      label: "Worst case (tap Save)",
      overrides: { translations: LONG_TRANSLATIONS, graphql: { [LOAD_QUERY]: customerAnswer(WORST_CASE_NAME, createWorstCaseNote()) } },
    },
  ];
}

export const POS_FORM_MODAL_SCENARIO: PosScenario = {
  name: "pos-form-modal",
  targets: [{ target: "pos.home.modal.render", module: "FormModal" }],
  // The modal sits on the home screen, which gives no customer. The cart's customer is the one it is about.
  base: { connectivity: "Connected", cart: { lineItems: [], customer: { id: CUSTOMER_ID } }, catalogue: {}, context: {}, translations, session: {} },
  graphql: { [LOAD_QUERY]: customerAnswer("Jordan Rivera", createSavedNote()), [SAVE_MUTATION]: SAVED_ANSWER },
  states: createStates(),
};
