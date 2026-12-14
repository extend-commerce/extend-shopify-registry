import { describe, expect, it } from "vitest";

import { readPosDetails } from "@/lib/polish/templates/catalogue";
import { POS_FORM_MODAL_TEMPLATE } from "@/lib/polish/templates/pos-form-modal-template";

import { resolveHostLayout } from "../runtime/host-layout";
import { POS_FORM_MODAL_SCENARIO } from "./pos-form-modal-scenario";
import { resolveScenarioRun } from "./pos-scenario";

const STATE_KEYS = ["empty", "filled", "errors", "saving", "saved", "failed", "denied", "changed", "loading", "load-failed", "offline", "no-customer", "worst-case"];

function runOf(stateKey: string) {
  return resolveScenarioRun(POS_FORM_MODAL_SCENARIO, stateKey, "ipad");
}

function readSavedNote(fixture: unknown): Record<string, unknown> {
  const value = JSON.parse(JSON.stringify(fixture)).data.customer.metafield?.value;
  return value === undefined ? {} : JSON.parse(value);
}

describe("the pos-form-modal scenario", () => {
  it("runs the catalogue's own target, from the file its registry item ships", () => {
    const { targets } = readPosDetails(POS_FORM_MODAL_TEMPLATE);

    expect(POS_FORM_MODAL_SCENARIO.targets).toEqual(targets.map(({ target, file }) => ({ target, module: file.slice(file.lastIndexOf("/") + 1).replace(/\.tsx$/, "") })));
  });

  it("opens the modal sheet at once, because its one target is a modal", () => {
    const layout = resolveHostLayout(POS_FORM_MODAL_SCENARIO);

    expect(layout.entryPlacement).toBe("modal");
    expect(layout.isSheetOpenAtStart).toBe(true);
  });

  it("has a state for each way the form can look, starting with the empty one", () => {
    expect(POS_FORM_MODAL_SCENARIO.states.map((state) => state.key)).toEqual(STATE_KEYS);
  });

  it("puts the customer in the cart, as the home screen gives no customer of its own", () => {
    expect(runOf("empty").standIn.cart.customer).toEqual({ id: 1001 });
    expect(runOf("empty").standIn.context).toEqual({});
    expect(runOf("no-customer").standIn.cart.customer).toBeUndefined();
  });

  it("answers the empty state with a customer who has no saved note, and the filled state with one", () => {
    expect(readSavedNote(runOf("empty").fetch.graphql.ContactNote)).toEqual({});
    expect(readSavedNote(runOf("filled").fetch.graphql.ContactNote)).toMatchObject({ subject: "Prefers calls after 5 pm", method: "phone" });
  });

  it("saves a follow-up date that is still in the future whenever the scenario was loaded", () => {
    const { followUpOn } = readSavedNote(runOf("filled").fetch.graphql.ContactNote);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    expect(String(followUpOn) > today).toBe(true);
  });

  it("only slows the save in the saving state, and holds the load in the loading state", () => {
    expect(runOf("saving").fetch.graphql.SaveContactNote?.delayMs).toBe(4000);
    expect(runOf("saving").fetch.graphql.ContactNote?.delayMs).toBeUndefined();
    expect(runOf("loading").fetch.graphql.ContactNote?.delayMs).toBeGreaterThan(60_000);
  });

  it("answers the save with userErrors in the failed state and with GraphQL errors in the denied state", () => {
    expect(JSON.stringify(runOf("failed").fetch.graphql.SaveContactNote)).toContain('"userErrors":[{');
    expect(runOf("denied").fetch.graphql.SaveContactNote).toHaveProperty("errors");
  });

  it("fails every request in the load-failed state and turns the fetch stand-in offline in the offline state", () => {
    expect(runOf("load-failed").fetch.failureMessage).toBeTruthy();
    expect(runOf("offline").standIn.connectivity).toBe("Disconnected");
    expect(runOf("offline").fetch.isOffline).toBe(true);
  });

  it("gives the worst case a very long name, subject, email and note that are over the limits, and the longest translations", () => {
    const { standIn, fetch } = runOf("worst-case");
    const note = readSavedNote(fetch.graphql.ContactNote);

    expect(JSON.stringify(fetch.graphql.ContactNote)).toContain("Alexandria Montgomery-Featherstonehaugh");
    expect(String(note.subject).length).toBeGreaterThan(60);
    expect(String(note.note).length).toBeGreaterThan(500);
    expect(String(note.email).length).toBeGreaterThan(80);
    expect(String(standIn.translations.save_button).length).toBeGreaterThan(String(runOf("empty").standIn.translations.save_button).length);
  });
});
