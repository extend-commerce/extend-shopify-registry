// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { readSetupGuide } from "@/lib/polish/read-setup-guide";

import SetupPage from "./page";

function readShownSnippets(): string[] {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<SetupPage />);
  return [...container.querySelectorAll("pre code")].map((code) => code.textContent ?? "");
}

describe("the setup page", () => {
  it("shows the commands and config exactly as docs/polish-setup.md has them", () => {
    const guide = readSetupGuide();

    expect(readShownSnippets()).toEqual([
      guide.runPolishCommands,
      guide.polishAddCommand,
      guide.polishConfigJson,
      guide.shopifyDevAddCommand,
      guide.shadcnInitCommand,
      guide.registryAddCommand,
      guide.agentInstruction,
    ]);
  });

  it("names the three MCPs and what each does", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToStaticMarkup(<SetupPage />);

    const items = [...container.querySelectorAll("li")].map((item) => item.textContent);

    expect(items).toEqual(readSetupGuide().mcps.map((mcp) => `${mcp.name} ${mcp.job}`));
  });

  it("warns that the Dev MCP sends data to Shopify and links to the opt-out steps", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToStaticMarkup(<SetupPage />);

    expect(container.textContent).toContain("sends tool inputs and results to Shopify");
    const optOutLink = container.querySelector('a[href$="#the-dev-mcp-sends-data-to-shopify"]');
    expect(optOutLink?.textContent).toBe("how to opt out");
  });
});
