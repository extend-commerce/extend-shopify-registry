import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { findTemplate } from "@/lib/polish/templates/catalogue";
import { REGISTERED_TEMPLATES } from "@/lib/polish/templates/registered-templates";

import { ExtensionTemplatePage } from "./extension-template-page";
import { findExtensionScenario } from "./scenarios/find-extension-scenario";

async function renderPage(name: string, query: { state?: string; width?: string } = {}): Promise<string> {
  const entry = findTemplate(REGISTERED_TEMPLATES, name);
  if (!entry || (entry.surface !== "checkout" && entry.surface !== "customer-account")) throw new Error(`${name} is not an extension template`);
  const scenario = await findExtensionScenario(name);
  if (!scenario) throw new Error(`${name} has no scenario`);
  return renderToStaticMarkup(<ExtensionTemplatePage entry={entry} scenario={scenario} query={query} />);
}

describe("the gallery page of an extension template", () => {
  it("shows the title, the files with their targets, the notes and the rules", async () => {
    const html = await renderPage("checkout-banner");

    expect(html).toContain("Checkout banner");
    expect(html).toContain("Banner.tsx");
    expect(html).toContain("en.default.json");
    expect(html).toContain("shopify.extension.toml");
    expect(html).toContain("Notes");
    expect(html).toContain("EXT-FDB-03");
  });

  it("offers every state of the scenario to pick", async () => {
    const html = await renderPage("checkout-order-note");

    for (const label of ["No note yet", "Note saved", "Longest note", "Slow save", "Answers after 10 seconds", "Save fails", "Instructions say no"]) {
      expect(html).toContain(label);
    }
  });

  it("starts on the state and width the address asks for", async () => {
    const html = await renderPage("checkout-metafield-field", { state: "save-fails", width: "mobile" });

    expect(html).toMatch(/state=save-fails/);
    expect(html).toMatch(/width=mobile/);
  });
});
