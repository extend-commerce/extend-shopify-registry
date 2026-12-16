// @vitest-environment jsdom
import { posListTemplate } from "@shopify/ui-extensions/point-of-sale";
import { describe, expect, it } from "vitest";

import type { PosListRow } from "./pos-list-types";
import { readRowValue, renderTemplateNodes } from "./render-pos-list-template";

function renderToHtml(templateNodes: Parameters<typeof renderTemplateNodes>[0], row: PosListRow): string {
  const container = document.createElement("div");
  container.append(...renderTemplateNodes(templateNodes, row));
  return container.innerHTML;
}

function compile(markup: ReturnType<typeof posListTemplate>): Parameters<typeof renderTemplateNodes>[0] {
  const [template] = markup.templates;
  if (!template) throw new Error("The test template compiled to nothing");
  return template.children;
}

const ROW: PosListRow = { id: "1", templateFor: "p", name: "Jane Doe", points: 120, customer: { tier: "Gold" }, isMember: true, note: "" };

describe("readRowValue", () => {
  it("reads a dotted path and gives undefined for a path that leads nowhere", () => {
    expect(readRowValue(ROW, "customer.tier")).toBe("Gold");
    expect(readRowValue(ROW, "customer.missing.deeper")).toBeUndefined();
    expect(readRowValue(ROW, "nothing")).toBeUndefined();
  });
});

describe("renderTemplateNodes", () => {
  it("fills text with row fields, as the templates Shopify's helper compiles describe", () => {
    const nodes = compile(posListTemplate`<s-pos-list-item templateId="p"><s-text>Hi {{name}}, you have {{points}} points</s-text></s-pos-list-item>`);
    expect(renderToHtml(nodes, ROW)).toBe("<s-text>Hi Jane Doe, you have 120 points</s-text>");
  });

  it("renders a missing field as empty text", () => {
    const nodes = compile(posListTemplate`<s-pos-list-item templateId="p"><s-text>[{{nothing}}]</s-text></s-pos-list-item>`);
    expect(renderToHtml(nodes, ROW)).toBe("<s-text>[]</s-text>");
  });

  it("sets literal props as attributes and a valueless prop as an empty attribute", () => {
    const nodes = compile(posListTemplate`<s-pos-list-item templateId="p"><s-badge tone="success" disabled>Active</s-badge></s-pos-list-item>`);
    expect(renderToHtml(nodes, ROW)).toBe('<s-badge tone="success" disabled="">Active</s-badge>');
  });

  it("builds a prop from segments", () => {
    const nodes = compile(posListTemplate`<s-pos-list-item templateId="p"><s-icon accessibilityLabel="Tier {{customer.tier}}"></s-icon></s-pos-list-item>`);
    expect(renderToHtml(nodes, ROW)).toBe('<s-icon accessibilitylabel="Tier Gold"></s-icon>');
  });

  it("keeps the type of a bound field by setting it as a property", () => {
    const [node] = renderTemplateNodes(compile(posListTemplate`<s-pos-list-item templateId="p"><s-box bind:padding="name"></s-box></s-pos-list-item>`), ROW);
    expect(Reflect.get(node, "padding")).toBe("Jane Doe");
  });

  it("renders the children of an if block only when the field is truthy", () => {
    const nodes = compile(posListTemplate`<s-pos-list-item templateId="p"><s-stack>{{#if isMember}}<s-text>Member</s-text>{{/if}}{{#if note}}<s-text>Note</s-text>{{/if}}</s-stack></s-pos-list-item>`);
    expect(renderToHtml(nodes, ROW)).toBe("<s-stack><s-text>Member</s-text></s-stack>");
  });
});
