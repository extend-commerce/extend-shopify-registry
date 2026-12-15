import { describe, expect, it } from "vitest";

import { readPosDetails } from "@/lib/polish/templates/catalogue";
import { POS_ORDER_ITEMS_ACTION_TEMPLATE } from "@/lib/polish/templates/pos-order-items-action-template";

import { resolveHostLayout } from "../runtime/host-layout";
import { POS_ORDER_ITEMS_ACTION_SCENARIO } from "./pos-order-items-action-scenario";
import { resolveScenarioRun } from "./pos-scenario";

const STATE_KEYS = ["menu-item", "loading", "ready", "empty", "submitting", "done", "some-refused", "failed", "refused", "timed-out", "load-failed", "offline", "worst-case", "worst-case-menu-item"];

function runOf(stateKey: string) {
  return resolveScenarioRun(POS_ORDER_ITEMS_ACTION_SCENARIO, stateKey, "ipad");
}

describe("the pos-order-items-action scenario", () => {
  it("runs the catalogue's own targets, from the files its registry item ships", () => {
    const { targets } = readPosDetails(POS_ORDER_ITEMS_ACTION_TEMPLATE);

    expect(POS_ORDER_ITEMS_ACTION_SCENARIO.targets).toEqual(targets.map(({ target, file }) => ({ target, module: file.slice(file.lastIndexOf("/") + 1).replace(/\.tsx$/, "") })));
  });

  it("draws the menu item on the order screen with the order's own lines, and opens the modal from it", () => {
    const layout = resolveHostLayout(POS_ORDER_ITEMS_ACTION_SCENARIO);

    expect(layout).toMatchObject({ backdrop: "detail-screen", entryPlacement: "menu-item", detailKind: "order" });
    expect(layout.modalTarget?.target).toBe("pos.order-details.action.render");
    expect(POS_ORDER_ITEMS_ACTION_SCENARIO.nativeLines?.map((line) => line.title)).toContain("Canvas tote, natural");
  });

  it("has a state for each way the menu item and modal can look, and opens the modal in all but the two menu item states", () => {
    const openStates = POS_ORDER_ITEMS_ACTION_SCENARIO.states.filter((state) => state.overrides.isModalOpen).map((state) => state.key);

    expect(POS_ORDER_ITEMS_ACTION_SCENARIO.states.map((state) => state.key)).toEqual(STATE_KEYS);
    expect(openStates).toEqual(STATE_KEYS.filter((key) => key !== "menu-item" && key !== "worst-case-menu-item"));
  });

  it("gives the modal the order, a backend at the template's URL, and the Direct API's lines", () => {
    const run = runOf("ready");

    expect(run.standIn.context.order).toEqual({ id: 5001, name: "#1001" });
    expect(run.fetch.backend?.url).toBe("https://your-app.example.com/api/repair-requests");
    expect(run.fetch.server?.({ operationName: "OrderLines", variables: { first: 50, after: null } })).toMatchObject({ data: { order: { lineItems: { pageInfo: { hasNextPage: false } } } } });
  });

  it("changes the invented order and backend for the states that need it", () => {
    const page = { operationName: "OrderLines", variables: { first: 50, after: null } };

    expect(runOf("worst-case").fetch.server?.(page)).toMatchObject({ data: { order: { lineItems: { pageInfo: { hasNextPage: true, endCursor: "offset:50" } } } } });
    expect(JSON.stringify(runOf("empty").fetch.server?.(page))).not.toContain('"currentQuantity":1');
    expect(runOf("loading").fetch.graphql.OrderLines).toMatchObject({ delayMs: 600_000 });
    expect(runOf("load-failed").fetch.failureMessage).toBeTruthy();
    expect(runOf("offline").fetch.isOffline).toBe(true);
  });

  it("gives the worst case a long line name and the longest translations", () => {
    const answer = runOf("worst-case").fetch.server?.({ operationName: "OrderLines", variables: { first: 1, after: null } });

    expect(JSON.stringify(answer).length).toBeGreaterThan(200);
    expect(String(runOf("worst-case").standIn.translations.menu_item_label).length).toBeGreaterThan(50);
  });
});
