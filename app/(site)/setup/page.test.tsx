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

  it("shows the POS section of the guide: the Dev MCP calls, the opt-out note and the one instruction line for every surface", () => {
    const guide = readSetupGuide();
    const container = document.createElement("div");
    container.innerHTML = renderToStaticMarkup(<SetupPage />);
    const heading = [...container.querySelectorAll("h2")].find((candidate) => candidate.textContent === "Building for POS");
    const section = heading?.parentElement;

    expect(section).toBeDefined();
    const steps = [...(section?.querySelectorAll("[role=listitem]") ?? [])].map((step) => step.textContent);
    expect(steps).toEqual(guide.pos.devMcpSteps.map((step, index) => `${index + 1}. ${step.replaceAll("`", "")}`));
    expect(section?.textContent).toContain(guide.pos.intro.replaceAll("`", ""));
    expect(section?.textContent).toContain("send tool inputs and results to Shopify");
    expect(section?.textContent).toContain("OPT_OUT_INSTRUMENTATION=true");
    expect([...(section?.querySelectorAll("code") ?? [])].map((code) => code.textContent)).toContain("learn_shopify_api");
    expect(container.textContent).toContain("This one line works for admin pages and for POS, checkout, and customer account extensions");
    expect(readShownSnippets().at(-1)).toBe('For any Shopify UI or copy, call Polish\'s `start_here` first and pass surface "admin", "pos", "checkout", or "customer-account" for the app you are building for.');
  });
});
