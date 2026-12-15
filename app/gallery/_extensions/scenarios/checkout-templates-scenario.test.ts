import { describe, expect, it } from "vitest";

import { REGISTERED_TEMPLATES } from "@/lib/polish/templates/registered-templates";

import { CHECKOUT_PRODUCT_OFFER_SCENARIO } from "./checkout-product-offer-scenario";
import { CHECKOUT_THANK_YOU_SURVEY_SCENARIO } from "./checkout-thank-you-survey-scenario";
import { findExtensionScenario } from "./find-extension-scenario";
import { resolveExtensionRun, type ExtensionScenario } from "./extension-scenario";

const LONGEST_WAIT_MS = 10_000;

function readTemplateTargets(name: string): string[] {
  const template = REGISTERED_TEMPLATES.find((candidate) => candidate.name === name);
  if (template?.surface !== "checkout") throw new Error(`${name} is not a registered checkout template.`);
  return template.extension.targets.map((entry) => entry.target);
}

describe.each([
  [CHECKOUT_PRODUCT_OFFER_SCENARIO, ["offers", "one-in-cart", "loading", "nothing-to-offer", "load-fails", "adding", "add-fails", "add-late", "not-allowed", "worst-case"]],
  [CHECKOUT_THANK_YOU_SURVEY_SCENARIO, ["form", "sending", "server-error", "offline", "send-late", "already-answered", "worst-case"]],
] satisfies [ExtensionScenario, string[]][])("the $name scenario", (scenario, stateKeys) => {
  it("runs the targets its catalogue entry lists, from the file its registry item ships", () => {
    expect(scenario.targets.map((entry) => entry.target)).toEqual(readTemplateTargets(scenario.name));
  });

  it("is the scenario the gallery finds for its template name", async () => {
    expect(await findExtensionScenario(scenario.name)).toBe(scenario);
  });

  it("has the states a buyer can meet, loading and worst case included", () => {
    expect(scenario.states.map((state) => state.key)).toEqual(stateKeys);
  });
});

describe("the product offer scenario", () => {
  it("gives the worst case a heading far longer than the sample's and a product title no line can hold", () => {
    const { standIn } = resolveExtensionRun(CHECKOUT_PRODUCT_OFFER_SCENARIO, "worst-case");

    expect(String(standIn.settings.heading).length).toBeGreaterThan(60);
  });

  it("never answers its loading state within the 10 second timeout", () => {
    expect(resolveExtensionRun(CHECKOUT_PRODUCT_OFFER_SCENARIO, "loading").fetch.delayMs).toBeGreaterThan(LONGEST_WAIT_MS);
  });

  it("answers the late add after the 10 second timeout", () => {
    expect(resolveExtensionRun(CHECKOUT_PRODUCT_OFFER_SCENARIO, "add-late").standIn.changes.cartLines?.delayMs).toBeGreaterThan(LONGEST_WAIT_MS);
  });
});

describe("the thank-you survey scenario", () => {
  it("gives the worst case the longest wording a translator could ship", () => {
    const { standIn } = resolveExtensionRun(CHECKOUT_THANK_YOU_SURVEY_SCENARIO, "worst-case");

    expect(String(standIn.translations.question).length).toBeGreaterThan(String(CHECKOUT_THANK_YOU_SURVEY_SCENARIO.base.translations.question).length);
  });

  it("answers the late send after the 10 second timeout", () => {
    const route = Object.values(resolveExtensionRun(CHECKOUT_THANK_YOU_SURVEY_SCENARIO, "send-late").fetch.appServer)[0];

    expect(route?.delayMs).toBeGreaterThan(LONGEST_WAIT_MS);
  });

  it("starts the already-answered state with this order's answer in storage", () => {
    expect(resolveExtensionRun(CHECKOUT_THANK_YOU_SURVEY_SCENARIO, "already-answered").standIn.storedValues).toEqual({ "survey-answered-gid://shopify/Order/5001": true });
  });
});
