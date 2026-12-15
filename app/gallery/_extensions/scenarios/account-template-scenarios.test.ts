import { describe, expect, it } from "vitest";

import { readExtensionDetails, type TemplateEntry } from "@/lib/polish/templates/catalogue";
import { ACCOUNT_ORDER_ACTION_TEMPLATE } from "@/lib/polish/templates/account-order-action-template";
import { ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE } from "@/lib/polish/templates/account-order-status-block-template";
import { ACCOUNT_PROFILE_BLOCK_TEMPLATE } from "@/lib/polish/templates/account-profile-block-template";

import { ACCOUNT_ORDER_ACTION_SCENARIO } from "./account-order-action-scenario";
import { ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO } from "./account-order-status-block-scenario";
import { ACCOUNT_PROFILE_BLOCK_SCENARIO } from "./account-profile-block-scenario";
import { resolveExtensionRun, type ExtensionScenario } from "./extension-scenario";
import { findExtensionScenario } from "./find-extension-scenario";

const CASES: readonly (readonly [Extract<TemplateEntry, { surface: "customer-account" }>, ExtensionScenario, readonly string[]])[] = [
  [ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE, ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO, ["earned", "one-point", "loading", "empty", "error", "offline", "worst-case"]],
  [ACCOUNT_ORDER_ACTION_TEMPLATE, ACCOUNT_ORDER_ACTION_SCENARIO, ["button", "open", "loading", "no-summary", "send-fails", "offline", "no-answer", "worst-case"]],
  [ACCOUNT_PROFILE_BLOCK_TEMPLATE, ACCOUNT_PROFILE_BLOCK_SCENARIO, ["ready", "worst-case"]],
];

describe.each(CASES.map(([entry, scenario, stateKeys]) => [entry.name, entry, scenario, stateKeys] as const))("the %s scenario", (_name, entry, scenario, stateKeys) => {
  it("is named for its template, and the preview finds it by that name", async () => {
    expect(scenario.name).toBe(entry.name);
    expect(await findExtensionScenario(entry.name)).toBe(scenario);
  });

  it("runs the catalogue's targets, each from a file its registry item ships", () => {
    const { targets, apiVersion } = readExtensionDetails(entry);

    expect(apiVersion).toBe("2026-10");
    expect(scenario.targets.map((target) => target.target)).toEqual(targets.map(({ target }) => target));
    for (const { file } of targets) expect(scenario.targets.map((target) => `${target.module}.tsx`)).toContain(file.split("/").at(-1));
  });

  it("has the states a customer can reach, with the worst case last", () => {
    expect(scenario.states.map((state) => state.key)).toEqual(stateKeys);
  });

  it("turns on exactly the capabilities the catalogue tells the app owner to turn on", () => {
    const { capabilities } = resolveExtensionRun(scenario, undefined).standIn;

    expect(capabilities).toEqual(readExtensionDetails(entry).capabilities.map((item) => item.capability));
  });

  it("starts from the translations of the template's own locale file", () => {
    expect(Object.keys(scenario.base.translations).length).toBeGreaterThan(2);
  });
});

describe("the worst cases", () => {
  it("give the order status block a long order name, a long tier and big numbers", () => {
    const { standIn, fetch } = resolveExtensionRun(ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO, "worst-case");

    expect(standIn.account.order?.name.length).toBeGreaterThan(30);
    expect(JSON.stringify(fetch.appServer)).toContain("lifetime benefits");
    expect(JSON.stringify(fetch.appServer)).toContain("48212600");
  });

  it("give the order action modal a long order name and a huge total", () => {
    const { fetch } = resolveExtensionRun(ACCOUNT_ORDER_ACTION_SCENARIO, "worst-case");

    expect(JSON.stringify(fetch.graphql)).toContain("REPLACEMENT");
    expect(JSON.stringify(fetch.graphql)).toContain("48212600");
  });

  it("give the profile block the longest wording", () => {
    const { standIn } = resolveExtensionRun(ACCOUNT_PROFILE_BLOCK_SCENARIO, "worst-case");

    expect(String(standIn.translations.heading).length).toBeGreaterThan(60);
    expect(String(standIn.translations.body).length).toBeGreaterThan(100);
  });
});

describe("the loading and no-answer states", () => {
  it("wait longer than the 10 second timeout, so the template shows what it shows while it waits", () => {
    const status = resolveExtensionRun(ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO, "loading");
    const action = resolveExtensionRun(ACCOUNT_ORDER_ACTION_SCENARIO, "loading");
    const noAnswer = resolveExtensionRun(ACCOUNT_ORDER_ACTION_SCENARIO, "no-answer");

    expect(status.fetch.appServer["POST https://app.example.com/order-loyalty"]?.delayMs).toBeGreaterThan(10_000);
    expect(action.fetch.graphql.InvoiceOrder?.delayMs).toBeGreaterThan(10_000);
    expect(noAnswer.fetch.appServer["POST https://app.example.com/invoice-requests"]?.delayMs).toBeGreaterThan(10_000);
  });
});
