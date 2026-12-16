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
  it("offers all seven Polish tools", async () => {
    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "check_copy",
      "check_design",
      "fill_table",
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

  it("check_design returns the rule ID, location, message and fix hint for code that breaks a rule", async () => {
    const code = ['<div className="p-2">', '  <div style={{ transition: "all 150ms ease-out" }} />', "</div>"].join("\n");

    const { text, isError } = await callTool("check_design", { code, language: "tsx" });

    expect(isError).toBe(false);
    expect(text).toContain("1 design rule flag.");
    expect(text).toContain("1. DES-04 at line 2, column 30:");
    expect(text).toContain("Found: transition: all 150ms ease-out");
    expect(text).toContain("Fix: Name the properties");
  });

  it("check_design says so when the code breaks no rule", async () => {
    const { text, isError } = await callTool("check_design", { code: ".a { color: var(--es-text); }", language: "css" });

    expect(isError).toBe(false);
    expect(text).toContain("No design rule flags found.");
  });

  it("check_copy returns, per string, the rule ID, message and fix hint of every rule broken", async () => {
    const { text, isError } = await callTool("check_copy", {
      strings: [
        { text: "Create Purchase Order", role: "heading" },
        { text: "Seamlessly add a rate card", role: "button" },
        { text: "Search orders", role: "placeholder" },
      ],
      appWordList: { terms: [{ preferred: "price list", synonyms: ["rate card"] }] },
    });

    expect(isError).toBe(false);
    expect(text).toContain("2 of 3 strings have problems");
    expect(text).toContain('## 1. heading "Create Purchase Order"');
    expect(text).toContain("- GRM-02:");
    expect(text).toContain("BANNED-WORD");
    expect(text).toContain("- CON-03:");
    expect(text).toContain("  Fix: ");
    expect(text).toContain("No problems in string 3.");
  });

  it("check_copy refuses a role it does not know", async () => {
    const { isError, text } = await callTool("check_copy", { strings: [{ text: "Save", role: "banner" }] });

    expect(isError).toBe(true);
    expect(text).toContain("role");
  });

  it("list_templates lists the list page with its gallery link on the server's own origin", async () => {
    const { text, isError } = await callTool("list_templates");

    expect(isError).toBe(false);
    expect(text).toContain("## list-page");
    expect(text).toContain(`- Gallery: ${new URL(inject("mcpUrl")).origin}/gallery/list-page`);
  });

  it("list_templates lists the detail and settings pages with their gallery links", async () => {
    const { text, isError } = await callTool("list_templates");
    const origin = new URL(inject("mcpUrl")).origin;

    expect(isError).toBe(false);
    expect(text).toContain("## detail-page");
    expect(text).toContain(`- Gallery: ${origin}/gallery/detail-page`);
    expect(text).toContain("## settings-page");
    expect(text).toContain(`- Gallery: ${origin}/gallery/settings-page`);
  });

  it("list_templates lists the empty state and onboarding templates with their gallery links", async () => {
    const { text, isError } = await callTool("list_templates");
    const origin = new URL(inject("mcpUrl")).origin;

    expect(isError).toBe(false);
    expect(text).toContain("## empty-state");
    expect(text).toContain(`- Gallery: ${origin}/gallery/empty-state`);
    expect(text).toContain("## onboarding");
    expect(text).toContain(`- Gallery: ${origin}/gallery/onboarding`);
  });

  it("list_templates accepts the admin app page surface", async () => {
    const { text, isError } = await callTool("list_templates", { surface: "admin app page" });

    expect(isError).toBe(false);
    expect(text).toContain("## list-page");
  });

  it("get_template returns the list page code, the components it needs and its rule IDs", async () => {
    const { text, isError } = await callTool("get_template", { name: "list-page" });

    expect(isError).toBe(false);
    expect(text).toContain("export function ListPage<Row extends TableRow>(");
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toMatch(/## Rules it follows\n\n.*TAB-08/);
    expect(text).toContain("## Sample copy");
  });

  it("get_template returns the detail page code, the save bar pieces it needs and its rule IDs", async () => {
    const { text, isError } = await callTool("get_template", { name: "detail-page" });

    expect(isError).toBe(false);
    expect(text).toContain("export function DetailPage(");
    expect(text).toContain('from "@/hooks/use-save-bar-form"');
    expect(text).toContain('from "@/components/ui/save-bar"');
    expect(text).toContain("- @extend-shopify/save-bar-form");
    expect(text).toMatch(/## Rules it follows\n\n.*FRM-01/);
    expect(text).toContain("## Sample copy");
  });

  it("get_template returns the settings page code, the save bar pieces it needs and its rule IDs", async () => {
    const { text, isError } = await callTool("get_template", { name: "settings-page" });

    expect(isError).toBe(false);
    expect(text).toContain("export function SettingsPage(");
    expect(text).toContain('from "@/components/ui/form-fields"');
    expect(text).toContain("- @extend-shopify/form-fields");
    expect(text).toMatch(/## Rules it follows\n\n.*FRM-01/);
  });

  it("get_template returns the empty state code, and says when to use the list page's own instead", async () => {
    const { text, isError } = await callTool("get_template", { name: "empty-state" });

    expect(isError).toBe(false);
    expect(text).toContain("export function NothingYetPage(");
    expect(text).toContain("export function SetupNeededPage(");
    expect(text).toContain("export function NoMatchesPage(");
    expect(text).toContain("Use the list page's built-in empty state when the page is a list page");
    expect(text).toMatch(/## Rules it follows\n\n.*EMP-04/);
  });

  it("get_template returns the onboarding code, the hook it needs and its rule IDs", async () => {
    const { text, isError } = await callTool("get_template", { name: "onboarding" });

    expect(isError).toBe(false);
    expect(text).toContain("export function OnboardingPage(");
    expect(text).toContain("export function SetupGuide(");
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toMatch(/## Rules it follows\n\n.*ONB-01/);
  });

  for (const name of ["list-page", "detail-page", "settings-page", "empty-state", "onboarding", "home-page", "create-page", "import-page", "report-page"]) {
    it(`get_template returns exactly the code \`shadcn add\` installs for ${name}`, async () => {
      const { text } = await callTool("get_template", { name });
      const builtItem: { files: { target: string; content: string }[] } = await (
        await fetch(new URL(`/r/${name}.json`, inject("mcpUrl")))
      ).json();

      for (const file of builtItem.files) {
        const installedContent = file.content
          .replaceAll("@/registry/extend-shopify/hooks/", "@/hooks/")
          .replaceAll("@/registry/extend-shopify/ui/", "@/components/ui/");
        expect(text).toContain(installedContent.trimEnd());
      }
    });
  }

  it("get_template refuses a template it does not have and names the ones it has", async () => {
    const { isError, text } = await callTool("get_template", { name: "checkout" });

    expect(isError).toBe(true);
    expect(text).toContain("list-page");
    expect(text).toContain("detail-page");
    expect(text).toContain("settings-page");
    expect(text).toContain("empty-state");
    expect(text).toContain("onboarding");
    expect(text).toContain("import-page");
  });

  describe("fill_table", () => {
    const rows = [
      { name: "#1001", createdAt: "2024-12-11T10:30:00Z", customer: { name: "Ada" }, total: { amount: "20.00", currencyCode: "USD" }, status: "PAID", items: [1, 2], quantity: 3 },
      { name: "#1002", createdAt: "2024-12-09", customer: { name: "Grace" }, total: { amount: "5.00", currencyCode: "USD" }, status: "PENDING", items: [], quantity: 10 },
    ];

    it("returns the whole list page with the inferred columns and their formats", async () => {
      const { text, isError } = await callTool("fill_table", { template: "list-page", rows });

      expect(isError).toBe(false);
      expect(text).toContain("| `customer.name` | Customer name | text | start |");
      expect(text).toContain("| `createdAt` | Created at | date | start |");
      expect(text).toContain("| `total` | Total | money | end |");
      expect(text).toContain("| `status` | Status | status | start | PAID: success, PENDING: warning |");
      expect(text).toContain("| `items` | Items | count | end |");
      expect(text).toContain("| `quantity` | Quantity | number | end |");
      expect(text).toContain("export function ListPage<Row extends TableRow>(");
      expect(text).toContain("- Status (status, reads `status`)");
      expect(text).toContain("- Currency (currency, reads `total.currencyCode`)");
    });

    it("returns exactly the page code `shadcn add` installs, without the price list sample", async () => {
      const { text } = await callTool("fill_table", { template: "list-page", rows });
      const builtItem: { files: { target: string; content: string }[] } = await (
        await fetch(new URL("/r/list-page.json", inject("mcpUrl")))
      ).json();

      for (const file of builtItem.files) {
        if (file.target.endsWith("/price-list.ts")) {
          expect(text).not.toContain("#### `components/list-page/price-list.ts`");
          continue;
        }
        const installedContent = file.content.replaceAll("@/registry/extend-shopify/hooks/", "@/hooks/");
        expect(text).toContain(installedContent.trimEnd());
      }
    });

    it("words the page for the resource it is given", async () => {
      const { text } = await callTool("fill_table", {
        template: "list-page",
        rows,
        resource: { singular: "order", plural: "orders" },
      });

      expect(text).toContain('resource: { singular: "order", plural: "orders" },');
      expect(text).not.toContain("no name was given");
    });

    it("says it used item and items when no resource is given", async () => {
      const { text } = await callTool("fill_table", { template: "list-page", rows });

      expect(text).toContain('no name was given, so the page says "item" and "items"');
    });

    it("changes a column when asked", async () => {
      const { text } = await callTool("fill_table", {
        template: "list-page",
        rows,
        columns: [{ key: "name", label: "Order" }, { key: "quantity", isHidden: true }],
      });

      expect(text).toContain('{ key: "name", label: "Order", format: "text" },');
      expect(text).not.toContain('key: "quantity"');
    });

    it("refuses more than 1,000 rows with a message that says the limit", async () => {
      const { isError, text } = await callTool("fill_table", {
        template: "list-page",
        rows: Array.from({ length: 1001 }, (_, index) => ({ index })),
      });

      expect(isError).toBe(true);
      expect(text).toContain("The list has 1,001 rows. The most Polish reads is 1,000.");
    });

    it("refuses a template it does not have and names the ones it has", async () => {
      const { isError, text } = await callTool("fill_table", { template: "checkout", rows });

      expect(isError).toBe(true);
      expect(text).toContain("list-page");
    });
  });

  it("answers a GET with 405, because the server is stateless", async () => {
    const response = await fetch(inject("mcpUrl"));

    expect(response.status).toBe(405);
  });

  describe("origin checks on the running server", () => {
    const initializeBody = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "origin-test", version: "0.0.0" } },
    });

    function post(headers: Record<string, string>): Promise<Response> {
      return fetch(inject("mcpUrl"), {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
        body: initializeBody,
      });
    }

    it("rejects a browser page from a foreign Origin", async () => {
      expect((await post({ origin: "https://evil.example.com" })).status).toBe(403);
    });

    it("answers a page served from localhost on the server's own port", async () => {
      const { port } = new URL(inject("mcpUrl"));

      expect((await post({ origin: `http://localhost:${port}` })).status).toBe(200);
    });

    it("answers a request with no Origin, like an agent", async () => {
      expect((await post({})).status).toBe(200);
    });
  });
});
