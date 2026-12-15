import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { REGISTERED_TEMPLATES } from "@/lib/polish/templates/registered-templates";

import { connectPolishClient, type PolishClient } from "./polish-client";

const FOOTER =
  'No surface given, so this is the admin answer. For POS, pass surface "pos". For checkout, pass surface "checkout". For customer accounts, pass surface "customer-account".';
const OTHER_SURFACES_LINE = [
  'POS: call start_here with surface "pos".',
  'Checkout: call start_here with surface "checkout".',
  'Customer accounts: call start_here with surface "customer-account".',
].join("\n");

// One valid call for each tool that takes a surface.
const SURFACE_CALLS = [
  { tool: "start_here", args: {} },
  { tool: "list_templates", args: {} },
  { tool: "get_rules", args: { topic: "copy" } },
  { tool: "check_copy", args: { strings: [{ text: "Add price list", role: "button" }] } },
  { tool: "check_design", args: { code: ".a { color: var(--es-text); }", language: "css" } },
];

let client: PolishClient;

beforeAll(async () => {
  client = await connectPolishClient(inject("mcpUrl"));
});

afterAll(async () => {
  await client.close();
});

describe("the surface parameter, called the way an agent calls it", () => {
  it("still offers seven tools, in the same order", async () => {
    expect(await client.listToolNames()).toEqual([
      "start_here",
      "list_templates",
      "get_template",
      "get_rules",
      "check_design",
      "check_copy",
      "fill_table",
    ]);
  });

  describe.each(SURFACE_CALLS)("$tool", ({ tool, args }) => {
    it("ends with the footer after a blank line when no surface is given", async () => {
      const { text, isError } = await client.callTool(tool, args);

      expect(isError).toBe(false);
      expect(text.endsWith(`\n\n${FOOTER}\n`)).toBe(true);
    });

    it.each(["admin", "admin app page"])("adds nothing to the admin answer for surface %s", async (surface) => {
      const withoutSurface = await client.callTool(tool, args);
      const withSurface = await client.callTool(tool, { ...args, surface });

      expect(withSurface.isError).toBe(false);
      expect(withSurface.text).not.toContain(FOOTER);
      expect(withSurface.text.startsWith("Surface:")).toBe(false);
      expect(withoutSurface.text.startsWith(withSurface.text)).toBe(true);
    });

    it("returns a tool error that lists the surfaces for a surface that does not exist", async () => {
      const { text, isError } = await client.callTool(tool, { ...args, surface: "storefront" });

      expect(isError).toBe(true);
      expect(text).toMatch(/admin.*pos.*checkout.*customer-account.*admin app page/);
    });

    it("still works when an older or newer client sends a key the tool does not know", async () => {
      const known = await client.callTool(tool, args);
      const withExtraKey = await client.callTool(tool, { ...args, futureOption: true });

      expect(withExtraKey).toEqual(known);
    });
  });

  it("start_here adds an Other surfaces line before the footer when no surface is given", async () => {
    const { text } = await client.callTool("start_here");

    expect(text).toContain(`## Other surfaces\n\n${OTHER_SURFACES_LINE}\n\n${FOOTER}\n`);
  });

  it("start_here leaves the Other surfaces line out of an explicit admin answer", async () => {
    const { text } = await client.callTool("start_here", { surface: "admin" });

    expect(text).not.toContain("Other surfaces");
  });

  it("get_template and fill_table take no surface and add no footer", async () => {
    const template = await client.callTool("get_template", { name: "list-page" });
    const filled = await client.callTool("fill_table", { template: "list-page", rows: [{ name: "#1001" }] });

    expect(template.text).not.toContain(FOOTER);
    expect(filled.text).not.toContain(FOOTER);
  });

  describe("surface pos, for a topic with no POS rules", () => {
    it.each(["layout", "tables", "onboarding"])(
      "get_rules for %s says there are no rules and names the topics that have some",
      async (topic) => {
        const { text, isError } = await client.callTool("get_rules", { topic, surface: "pos" });

        expect(isError).toBe(false);
        expect(text).toBe(
          `Surface: pos\n\nThere are no pos rules for the topic "${topic}". Topics with pos rules: copy, design, forms, errors, empty states, pos targets, pos components, pos device, checklists.\n`,
        );
      },
    );
  });

  describe("surface pos, for the copy tools", () => {
    it("get_rules for copy returns the shared rules, the eight POS rules and the banned words", async () => {
      const { text, isError } = await client.callTool("get_rules", { topic: "copy", surface: "pos" });

      expect(isError).toBe(false);
      expect(text.startsWith("Surface: pos\n\n")).toBe(true);
      expect(text).toContain("## GRM-02");
      expect(text).toContain("## POS-CPY-11");
      expect(text).toContain("## Banned words");
      expect(text).not.toContain("## CON-09");
    });

    it("check_copy flags OK as a button and Saved successfully as a banned word, without the footer", async () => {
      const { text, isError } = await client.callTool("check_copy", {
        strings: [
          { text: "OK", role: "button" },
          { text: "Saved successfully", role: "toast" },
        ],
        surface: "pos",
      });

      expect(isError).toBe(false);
      expect(text.startsWith("Surface: pos\n\n")).toBe(true);
      expect(text).toContain("POS-ACT-01");
      expect(text).toContain("BANNED-WORD");
      expect(text).not.toContain(FOOTER);
    });
  });

  // The templates a surface ships so far. A surface with none says so.
  const SURFACE_TEMPLATES: Record<"checkout" | "customer-account", readonly string[]> = { checkout: [], "customer-account": ["account-list-page", "account-order-form-page"] };

  describe.each([
    ["checkout", "polaris-checkout-extensions", "checkout editor", []],
    ["customer-account", "polaris-customer-account-extensions", "customer account preview link", ["account-order-status-block", "account-order-action", "account-profile-block"]],
  ] as const)("surface %s", (surface, api, realCheck, templates) => {
    it("start_here gives the extension workflow and the real check", async () => {
      const { text, isError } = await client.callTool("start_here", { surface });

      expect(isError).toBe(false);
      expect(text.startsWith(`Surface: ${surface}\n\n`)).toBe(true);
      expect(text).toContain(`\`api: "${api}"\``);
      expect(text).toContain("shopify app dev");
      expect(text).toContain(realCheck);
      expect(text).not.toContain(FOOTER);
      expect(text).not.toContain("pos-ui");
    });

    it("list_templates names the templates this surface has, or says there are none yet", async () => {
      const { text, isError } = await client.callTool("list_templates", { surface });
      const names = REGISTERED_TEMPLATES.filter((template) => template.surface === surface).map((template) => template.name);

      expect(isError).toBe(false);
      expect(text.startsWith(`Surface: ${surface}\n\n`)).toBe(true);
      if (names.length === 0) {
        expect(text).toBe(`Surface: ${surface}\n\nNo templates for the ${surface} surface yet. Pass surface "admin" for the admin ones.\n`);
        return;
      }
      for (const name of names) expect(text).toContain(name);
    });

    it("get_rules for copy returns buyer rules, and a topic with none names the ones that have some", async () => {
      const copy = await client.callTool("get_rules", { topic: "copy", surface });
      const layout = await client.callTool("get_rules", { topic: "layout", surface });

      expect(copy.isError).toBe(false);
      expect(copy.text).toContain("## EXT-CPY-01");
      expect(copy.text).toContain("## GRM-02");
      expect(layout.isError).toBe(false);
      expect(layout.text).toContain(`There are no ${surface} rules for the topic "layout".`);
      expect(layout.text).toContain("extension targets");
    });

    it("check_copy runs no surface rules and still flags a shared banned word", async () => {
      const { text, isError } = await client.callTool("check_copy", {
        strings: [
          { text: "OK", role: "button" },
          { text: "Saved successfully", role: "toast" },
        ],
        surface,
      });

      expect(isError).toBe(false);
      expect(text.startsWith(`Surface: ${surface}\n\n`)).toBe(true);
      expect(text).toContain("BANNED-WORD");
      expect(text).not.toContain("POS-ACT-01");
      expect(text).not.toContain(FOOTER);
    });

    it("check_design says Polish has no design checks yet and points at validate", async () => {
      const { text, isError } = await client.callTool("check_design", {
        code: "<s-banner></s-banner>",
        language: "tsx",
        surface,
        target: "purchase.checkout.block.render",
      });

      expect(isError).toBe(false);
      expect(text.startsWith(`Surface: ${surface}\n\n`)).toBe(true);
      expect(text).toContain("validate");
      expect(text).toContain(`surface "${surface}"`);
      expect(text).not.toContain("DES-");
      expect(text).not.toContain("no design checks");
      expect(text).not.toContain(FOOTER);
    });
  });
});
