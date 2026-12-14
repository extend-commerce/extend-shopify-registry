import { describe, expect, it } from "vitest";

import { type TemplateEntry } from "./catalogue";
import { renderExtensionTemplate } from "./render-extension-template";
import { type TemplateCode } from "./render-template";

const CODE: TemplateCode = { files: [], optionalParts: [] };

function checkoutEntry(accessScopes?: string[]): Extract<TemplateEntry, { surface: "checkout" }> {
  return {
    name: "checkout-note",
    title: "Checkout note",
    surface: "checkout",
    whenToUse: "When the order needs a note.",
    notes: ["Keep the note short."],
    sampleCopy: [{ role: "label", text: "Gift note" }],
    ruleIds: [],
    keptExceptions: [],
    registryDependencies: [],
    galleryPath: "/gallery/checkout-note",
    codeSource: "checkout-note",
    optionalParts: [],
    extension: {
      apiVersion: "2026-10",
      targets: [{ target: "purchase.checkout.block.render", file: "extensions/note/src/Block.tsx" }],
      localeFile: "extensions/note/locales/en.default.json",
      configSnippet: 'target = "purchase.checkout.block.render"',
      capabilities: [{ capability: "api_access", reason: "The block reads the order." }],
      ...(accessScopes === undefined ? {} : { accessScopes }),
    },
  };
}

describe("renderExtensionTemplate", () => {
  it("renders checkout capabilities, access scopes and the Dev MCP api, with no POS version", () => {
    const text = renderExtensionTemplate(checkoutEntry(["read_orders"]), CODE, "https://example.test");

    expect(text).toContain("Surface: checkout");
    expect(text).not.toContain("Minimum POS version");
    expect(text).toContain("- `api_access`: The block reads the order.");
    expect(text).toContain("Access scopes: `read_orders`.");
    expect(text).toContain('`api: "polaris-checkout-extensions"`');
    expect(text).toContain("checkout editor");
    expect(text).toContain("cannot use registry components, Tailwind, CSS or HTML elements");
    expect(text).toContain('surface "checkout"');
  });

  it("leaves the access scope line out when the template needs none", () => {
    expect(renderExtensionTemplate(checkoutEntry(), CODE, "https://example.test")).not.toContain("Access scopes");
  });

  it("says when a checkout template turns no capabilities on", () => {
    const entry = checkoutEntry();
    const withoutCapabilities = { ...entry, extension: { ...entry.extension, capabilities: [] } };

    expect(renderExtensionTemplate(withoutCapabilities, CODE, "https://example.test")).toContain("## Capabilities\n\nNone.");
  });
});
