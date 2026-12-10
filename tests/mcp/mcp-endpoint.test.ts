import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { z } from "zod";

const TOPICS = ["copy", "design", "layout", "tables", "forms", "errors", "empty states", "onboarding"];

const toolResultSchema = z.object({
  content: z.array(z.object({ type: z.literal("text"), text: z.string() })).min(1),
  isError: z.boolean().optional(),
});

let client: Client;

async function callTool(
  name: string,
  args: Record<string, unknown> = {},
): Promise<{ isError: boolean; text: string }> {
  const result = toolResultSchema.parse(await client.callTool({ name, arguments: args }));
  return { isError: result.isError === true, text: result.content[0].text };
}

beforeAll(async () => {
  client = new Client({ name: "polish-test-client", version: "0.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(inject("mcpUrl"))));
});

afterAll(async () => {
  await client.close();
});

describe("the Polish MCP endpoint, called the way an agent calls it", () => {
  it("offers start_here, get_rules, list_templates and get_template", async () => {
    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "get_rules",
      "get_template",
      "list_templates",
      "start_here",
    ]);
  });

  it("start_here returns the workflow, the component order and the MCP split", async () => {
    const { text, isError } = await callTool("start_here");

    expect(isError).toBe(false);
    expect(text).toContain("## Workflow");
    expect(text).toContain("check_copy on every string and check_design on the code");
    expect(text).toContain("## Component order");
    expect(text).toContain("Shopify Dev MCP checks your code");
    expect(text).toContain("shadcn MCP installs registry components");
    expect(text).toContain("Polish (this MCP) gives templates, rules and taste");
  });

  it.each(TOPICS)("get_rules returns rules for %s, each with ID, check type, reason and source", async (topic) => {
    const { text, isError } = await callTool("get_rules", { topic });

    expect(isError).toBe(false);
    expect(text).toMatch(/^## [A-Z]{3}-\d{2}$/m);
    expect(text).toMatch(/^- Check: (lint|review|measure)$/m);
    expect(text).toMatch(/^- Reason: .+$/m);
    expect(text).toMatch(/^- Source: \[.+\]\(https:\/\/.+\)$/m);
  });

  it("get_rules returns the copy rule for sentence case, and the banned words, for copy", async () => {
    const { text } = await callTool("get_rules", { topic: "copy" });

    expect(text).toContain("- Rule: Sentence case for headings, subheadings, buttons, card titles and email subjects.");
    expect(text).toContain("- seamlessly:");
  });

  it("get_rules returns the 12 copy and 10 design questions for checklists", async () => {
    const { text } = await callTool("get_rules", { topic: "checklists" });

    expect(text).toContain("1. Does each heading say what the page or section is for, in plain words?");
    expect(text).toContain("12. Does it still read right with long names, and with zero, one and many items?");
    expect(text).toContain("1. Does every animation have a purpose tied to something the merchant just did?");
    expect(text).toContain("10. Do our custom pieces look like they belong next to Shopify's components?");
  });

  it("get_rules refuses a topic it does not know", async () => {
    const { isError, text } = await callTool("get_rules", { topic: "colours" });

    expect(isError).toBe(true);
    expect(text).toContain("topic");
  });

  it("list_templates lists the list page with its gallery link on the server's own origin", async () => {
    const { text, isError } = await callTool("list_templates");

    expect(isError).toBe(false);
    expect(text).toContain("## list-page");
    expect(text).toContain(`- Gallery: ${new URL(inject("mcpUrl")).origin}/gallery/list-page`);
  });

  it("list_templates accepts the admin app page surface", async () => {
    const { text, isError } = await callTool("list_templates", { surface: "admin app page" });

    expect(isError).toBe(false);
    expect(text).toContain("## list-page");
  });

  it("get_template returns the list page code, the components it needs and its rule IDs", async () => {
    const { text, isError } = await callTool("get_template", { name: "list-page" });

    expect(isError).toBe(false);
    expect(text).toContain("export function ListPage(");
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toMatch(/## Rules it follows\n\n.*TAB-08/);
    expect(text).toContain("## Sample copy");
  });

  it("get_template returns exactly the code `shadcn add` installs", async () => {
    const { text } = await callTool("get_template", { name: "list-page" });
    const builtItem: { files: { target: string; content: string }[] } = await (
      await fetch(new URL("/r/list-page.json", inject("mcpUrl")))
    ).json();

    for (const file of builtItem.files) {
      const installedContent = file.content.replaceAll("@/registry/extend-shopify/hooks/", "@/hooks/");
      expect(text).toContain(installedContent.trimEnd());
    }
  });

  it("get_template refuses a template it does not have and names the ones it has", async () => {
    const { isError, text } = await callTool("get_template", { name: "checkout" });

    expect(isError).toBe(true);
    expect(text).toContain("list-page");
  });

  it("answers a GET with 405, because the server is stateless", async () => {
    const response = await fetch(inject("mcpUrl"));

    expect(response.status).toBe(405);
  });
});
