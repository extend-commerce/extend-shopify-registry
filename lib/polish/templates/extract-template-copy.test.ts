import { describe, expect, it } from "vitest";

import { extractTemplateCopy } from "./extract-template-copy";

function extractFromTsx(source: string) {
  return extractTemplateCopy([{ target: "example.tsx", content: source }]);
}

describe("extractTemplateCopy", () => {
  it("reads the text inside an HTML heading as a heading string", () => {
    const strings = extractFromTsx("export const a = <section><h2>Set up your agent</h2><p>Connect three servers.</p></section>;");

    expect(strings).toEqual([
      { text: "Set up your agent", role: "heading" },
      { text: "Connect three servers.", role: "body" },
    ]);
  });

  it("reads the text inside a button as a button string", () => {
    const strings = extractFromTsx("export const a = <s-button>Create price list</s-button>;");

    expect(strings).toContainEqual({ text: "Create price list", role: "button" });
  });

  it("reads a link as a button, but a breadcrumb or a link inside a sentence as a label", () => {
    const strings = extractFromTsx(
      '<><s-link href="/a">Learn more</s-link><s-link slot="breadcrumb-actions" href="/b">Price lists</s-link><s-text>Read about <s-link href="/c">pricing rules</s-link></s-text></>;',
    );

    expect(strings).toEqual(
      expect.arrayContaining([
        { text: "Learn more", role: "button" },
        { text: "Price lists", role: "label" },
        { text: "pricing rules", role: "label" },
      ]),
    );
  });

  it("reads the copy attributes of an element with the role each one has", () => {
    const strings = extractFromTsx(
      '<s-section heading="Pricing" subheading="Choose a currency"><s-text-field label="Name" placeholder="Search names" error="Enter a name" details="Shown on invoices" /></s-section>;',
    );

    expect(strings).toEqual(
      expect.arrayContaining([
        { text: "Pricing", role: "heading" },
        { text: "Choose a currency", role: "body" },
        { text: "Name", role: "label" },
        { text: "Search names", role: "placeholder" },
        { text: "Enter a name", role: "error" },
        { text: "Shown on invoices", role: "body" },
      ]),
    );
  });

  it("collapses the whitespace of text that spans several lines", () => {
    const strings = extractFromTsx("<s-text>\n  Price lists set the prices\n  a group pays.\n</s-text>;");

    expect(strings).toContainEqual({ text: "Price lists set the prices a group pays.", role: "body" });
  });

  it("keeps the placeholder of a template literal so the check can mask it", () => {
    const strings = extractFromTsx("<s-checkbox accessibilityLabel={`Select ${row.name}`} />;");

    expect(strings).toContainEqual({ text: "Select ${row.name}", role: "label" });
  });

  it("reads both branches of a conditional", () => {
    const strings = extractFromTsx('<s-empty-state heading={isSearch ? "No matches" : "No results yet"} />;');

    expect(strings.map((string) => string.text)).toEqual(expect.arrayContaining(["No matches", "No results yet"]));
  });

  it("reads the message of a toast", () => {
    const strings = extractFromTsx('function save() { shopify.toast.show("Settings saved"); }');

    expect(strings).toContainEqual({ text: "Settings saved", role: "toast" });
  });

  it("ignores attributes that are not copy, such as variant and slot", () => {
    const strings = extractFromTsx('<s-button variant="primary" slot="primary-action" tone="critical" />;');

    expect(strings).toEqual([]);
  });

  it("reads capitalised label strings from plain TypeScript, and ignores codes and keys", () => {
    const strings = extractTemplateCopy([
      {
        target: "labels.ts",
        content: 'const STATUS_LABELS = { active: "Active" }; const LOCALE = "en-US"; const NOT_SET = "Not set";',
      },
    ]);

    expect(strings.map((string) => string.text).sort()).toEqual(["Active", "Not set"]);
  });

  it("reads a string assigned to an errors property as an error message", () => {
    const strings = extractTemplateCopy([{ target: "validate.ts", content: 'errors.name = "Enter a name";' }]);

    expect(strings).toEqual([{ text: "Enter a name", role: "error" }]);
  });

  it("does not report the same string and role twice", () => {
    const strings = extractFromTsx("<><s-button>Cancel</s-button><s-button>Cancel</s-button></>;");

    expect(strings.filter((string) => string.text === "Cancel")).toHaveLength(1);
  });
});
