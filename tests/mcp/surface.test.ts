import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { connectPolishClient, type PolishClient } from "./polish-client";

const FOOTER = "No surface given, so this is the admin answer.";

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

    it.each(["checkout", "pos"])("returns a tool error that lists admin and admin app page for the surface %s", async (surface) => {
      const { text, isError } = await client.callTool(tool, { ...args, surface });

      expect(isError).toBe(true);
      expect(text).toMatch(/admin.*admin app page/);
    });

    it("still works when an older or newer client sends a key the tool does not know", async () => {
      const known = await client.callTool(tool, args);
      const withExtraKey = await client.callTool(tool, { ...args, futureOption: true });

      expect(withExtraKey).toEqual(known);
    });
  });

  it("get_template and fill_table take no surface and add no footer", async () => {
    const template = await client.callTool("get_template", { name: "list-page" });
    const filled = await client.callTool("fill_table", { template: "list-page", rows: [{ name: "#1001" }] });

    expect(template.text).not.toContain(FOOTER);
    expect(filled.text).not.toContain(FOOTER);
  });
});
