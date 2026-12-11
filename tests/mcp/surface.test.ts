import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { connectPolishClient, type PolishClient } from "./polish-client";

const FOOTER = 'No surface given, so this is the admin answer. For POS, pass surface "pos".';
const OTHER_SURFACES_LINE = 'POS: call start_here with surface "pos".';

const RULE_TOPICS = ["copy", "design", "layout", "tables", "forms", "errors", "empty states", "onboarding", "checklists"];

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

    it("returns a tool error that lists admin, pos and admin app page for a surface that does not exist", async () => {
      const { text, isError } = await client.callTool(tool, { ...args, surface: "checkout" });

      expect(isError).toBe(true);
      expect(text).toMatch(/admin.*pos.*admin app page/);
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

  describe("surface pos, while there is no POS content", () => {
    it.each(SURFACE_CALLS.filter((call) => call.tool !== "get_rules"))(
      "$tool starts with the Surface line and says there is nothing yet",
      async ({ tool, args }) => {
        const { text, isError } = await client.callTool(tool, { ...args, surface: "pos" });

        expect(isError).toBe(false);
        expect(text).toMatch(/^Surface: pos\n\nNo .+ for the pos surface yet\./);
        expect(text).not.toContain(FOOTER);
      },
    );

    it("list_templates says there are no templates for the surface", async () => {
      const { text } = await client.callTool("list_templates", { surface: "pos" });

      expect(text).toContain("No templates for the pos surface yet.");
    });

    it.each(RULE_TOPICS)("get_rules for %s says there are no rules and names the topics that have some", async (topic) => {
      const { text, isError } = await client.callTool("get_rules", { topic, surface: "pos" });

      expect(isError).toBe(false);
      expect(text).toBe(
        `Surface: pos\n\nThere are no pos rules for the topic "${topic}". Topics with pos rules: none yet.\n`,
      );
    });
  });
});
