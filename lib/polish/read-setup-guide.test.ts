import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { GUIDE_MCP_ORIGIN, GUIDE_REGISTRY_ORIGIN, applyOrigin } from "./guide-origin";
import { parseSetupGuide, readSetupGuide } from "./read-setup-guide";

describe("readSetupGuide", () => {
  const guide = readSetupGuide();

  it("reads the one-line Polish command and the Polish-only config", () => {
    expect(guide.polishAddCommand).toBe(`claude mcp add --transport http polish ${GUIDE_MCP_ORIGIN}/mcp`);
    expect(Object.keys(JSON.parse(guide.polishConfigJson).mcpServers)).toEqual(["polish"]);
  });

  it("reads the registry install command", () => {
    expect(guide.registryAddCommand).toBe(`npx shadcn@latest registry add @extend-shopify=${GUIDE_REGISTRY_ORIGIN}/r/{name}.json`);
  });

  it("reads the three MCPs with what each does", () => {
    expect(guide.mcps.map((mcp) => mcp.name)).toEqual(["Polish", "Shopify Dev MCP", "shadcn MCP"]);
    expect(guide.mcps.every((mcp) => mcp.job.endsWith("."))).toBe(true);
  });

  it("reads the shared config with all three servers and the line for the agent's instructions", () => {
    expect(Object.keys(JSON.parse(guide.sharedConfigJson).mcpServers)).toEqual(["polish", "shopify-dev-mcp", "shadcn"]);
    expect(guide.agentInstruction).toBe(
      "For any Shopify UI or copy, call Polish's `start_here` first and pass surface \"admin\", \"pos\", \"checkout\", or \"customer-account\" for the app you are building for.",
    );
  });

  it("reads the POS section: what POS is, the two Dev MCP calls and the note about data sent to Shopify", () => {
    expect(guide.pos.intro).toContain('surface "pos"');
    expect(guide.pos.devMcpSteps).toHaveLength(3);
    expect(guide.pos.devMcpSteps[0]).toContain('`learn_shopify_api` with `api: "pos-ui"`');
    expect(guide.pos.devMcpSteps[1]).toContain("`validate`");
    expect(guide.pos.telemetryNote).toContain("send tool inputs and results to Shopify");
    expect(guide.pos.telemetryNote).toContain("OPT_OUT_INSTRUMENTATION=true");
  });

  it("reads the checkout and customer account sections in the same shape as POS", () => {
    expect(guide.checkout.intro).toContain('surface "checkout"');
    expect(guide.checkout.devMcpSteps[0]).toContain('`api: "polaris-checkout-extensions"`');
    expect(guide.customerAccount.intro).toContain('surface "customer-account"');
    expect(guide.customerAccount.devMcpSteps).toHaveLength(3);
    expect(guide.customerAccount.devMcpSteps[2]).toContain('surface "customer-account"');
  });

  it("fails loudly when the guide loses a block the page shows", () => {
    expect(() => parseSetupGuide("# Set up\n")).toThrow(/no bash block/);
  });

  it("fails loudly when the POS section has no steps or no note about data sent to Shopify", () => {
    const guide = readFileSync(join(process.cwd(), "docs", "polish-setup.md"), "utf8");

    expect(() => parseSetupGuide(guide.replace("## 6. Build for POS", "## 6. Something else"))).toThrow(/no section 6 for POS/);
    expect(() => parseSetupGuide(guide.replace(/^\d+\. .*`.*$/gm, ""))).toThrow(/no numbered Dev MCP steps/);
    expect(() => parseSetupGuide(guide.replace("### The Dev MCP sends data to Shopify", "### Something else"))).toThrow(/no note about the Dev MCP sending data/);
  });
});

describe("applyOrigin", () => {
  it("points the MCP address and the registry address at the origin you are on", () => {
    const code = `${GUIDE_MCP_ORIGIN}/mcp and ${GUIDE_REGISTRY_ORIGIN}/r/{name}.json`;

    expect(applyOrigin(code, "https://preview.example.com")).toBe("https://preview.example.com/mcp and https://preview.example.com/r/{name}.json");
  });
});
