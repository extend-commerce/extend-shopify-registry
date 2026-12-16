import { describe, expect, it } from "vitest";

import { readPosDetails } from "@/lib/polish/templates/catalogue";
import { POS_LIST_SELECT_TEMPLATE } from "@/lib/polish/templates/pos-list-select-template";

import { resolveHostLayout } from "../runtime/host-layout";
import { findPosScenario } from "./find-pos-scenario";
import { POS_LIST_SELECT_SCENARIO } from "./pos-list-select-scenario";
import { resolveScenarioRun } from "./pos-scenario";

const STATE_KEYS = [
  "data",
  "loading",
  "loading-more",
  "load-more-failed",
  "empty",
  "no-matches",
  "error",
  "offline",
  "second-screen",
  "second-screen-single",
  "second-screen-many",
  "second-screen-loading",
  "second-screen-error",
  "second-screen-offline",
  "adding",
  "add-failed",
  "worst-case",
  "worst-case-second-screen",
];

function runOf(stateKey: string) {
  return resolveScenarioRun(POS_LIST_SELECT_SCENARIO, stateKey, "ipad");
}

describe("the pos-list-select scenario", () => {
  it("runs the catalogue's own target, from the file its registry item ships", () => {
    const { targets } = readPosDetails(POS_LIST_SELECT_TEMPLATE);

    expect(POS_LIST_SELECT_SCENARIO.targets).toEqual(
      targets.map(({ target, file }) => ({ target, module: file.slice(file.lastIndexOf("/") + 1).replace(/\.tsx$/, "") })),
    );
  });

  it("is found by the gallery under the template's name", async () => {
    expect(await findPosScenario("pos-list-select")).toBe(POS_LIST_SELECT_SCENARIO);
  });

  it("opens the modal as the page loads, because the template has no tile", () => {
    expect(resolveHostLayout(POS_LIST_SELECT_SCENARIO).isSheetOpenAtStart).toBe(true);
  });

  it("has a state for each way the list and the second screen can look", () => {
    expect(POS_LIST_SELECT_SCENARIO.states.map((state) => state.key)).toEqual(STATE_KEYS);
  });

  it("is plain data that a server page can hand to the client", () => {
    expect(JSON.parse(JSON.stringify(POS_LIST_SELECT_SCENARIO))).toEqual(POS_LIST_SELECT_SCENARIO);
  });

  it("answers the first page of products from the scenario's server", async () => {
    const { fetch } = runOf("data");
    const answer = fetch.server?.({ operationName: "FindProducts", variables: { first: 50, after: null, query: "status:active" } });

    expect(JSON.stringify(answer)).toContain('"hasNextPage":true');
  });

  it("holds the first page in the loading state only", () => {
    expect(runOf("loading").fetch.graphql.FindProducts?.delayMs).toBeGreaterThan(60_000);
    expect(runOf("data").fetch.graphql.FindProducts).toBeUndefined();
  });

  it("starts the second-screen states on the selected-product screen with the product's id, title and image", () => {
    for (const key of STATE_KEYS.filter((stateKey) => stateKey.startsWith("second-screen") || stateKey.startsWith("add") || stateKey === "worst-case-second-screen")) {
      const openScreen = POS_LIST_SELECT_SCENARIO.states.find((state) => state.key === key)?.overrides.openScreen;
      expect(openScreen?.url, key).toBe("selected-product");
      expect(openScreen?.state, key).toMatchObject({ id: expect.stringMatching(/^gid:\/\/shopify\/Product\/\d+$/), title: expect.any(String) });
    }
    expect(POS_LIST_SELECT_SCENARIO.states.find((state) => state.key === "data")?.overrides.openScreen).toBeUndefined();
  });

  it("gives the worst case a thousand products with long names", () => {
    expect(POS_LIST_SELECT_SCENARIO.states.find((state) => state.key === "worst-case")?.overrides.server).toEqual({ productCount: 1000, hasLongNames: true });
  });

  it("makes the cart slow in the adding state and fail in the add-failed state", () => {
    expect(runOf("adding").standIn.cartCalls?.delayMs).toBeGreaterThan(1000);
    expect(runOf("add-failed").standIn.cartCalls?.failureMessage).toBeTruthy();
  });

  it("lets the cart add any variant that the shop's server lists", () => {
    expect(runOf("data").standIn.lookupVariant?.(1001 * 1000 + 1)).toMatchObject({ productId: 1001 });
  });

  it("turns the fetch stand-in offline in the offline states and fails every request in the error state", () => {
    expect(runOf("offline").fetch.isOffline).toBe(true);
    expect(runOf("second-screen-offline").fetch.isOffline).toBe(true);
    expect(runOf("error").fetch.failureMessage).toBeTruthy();
  });
});
