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
    expect(guide.agentInstruction).toBe("For any UI or copy, call Polish's `start_here` tool first.");
  });

  it("fails loudly when the guide loses a block the page shows", () => {
    expect(() => parseSetupGuide("# Set up\n")).toThrow(/no bash block/);
  });
});

describe("applyOrigin", () => {
  it("points the MCP address and the registry address at the origin you are on", () => {
    const code = `${GUIDE_MCP_ORIGIN}/mcp and ${GUIDE_REGISTRY_ORIGIN}/r/{name}.json`;

    expect(applyOrigin(code, "https://preview.example.com")).toBe("https://preview.example.com/mcp and https://preview.example.com/r/{name}.json");
  });
});
