import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { checkCopy } from "./check-copy";
import { appWordListSchema } from "./copy-check/app-word-list";

const guidePath = fileURLToPath(new URL("../../docs/polish-setup.md", import.meta.url));
const FENCED_BLOCK = /^```(\S+)(?: (\S+))?\n([\s\S]*?)^```$/gm;

type BlockQuery = { language: string; label?: string; contains?: string };

function readFencedBlock({ language, label, contains }: BlockQuery): string {
  const matches = [...readFileSync(guidePath, "utf8").matchAll(FENCED_BLOCK)];
  const block = matches.find(
    ([, blockLanguage, blockLabel, body]) =>
      blockLanguage === language && (label === undefined || blockLabel === label) && (contains === undefined || body.includes(contains)),
  );
  if (!block) throw new Error(`The setup guide has no matching ${language} block`);
  return block[3];
}

describe("the setup guide's app word list example", () => {
  const readExample = (): unknown => JSON.parse(readFencedBlock({ language: "json", label: "polish-words.json" }));

  it("is accepted by the schema check_copy uses", () => {
    expect(appWordListSchema.safeParse(readExample()).success).toBe(true);
  });

  it("makes check_copy flag a synonym of a preferred term", () => {
    const appWordList = appWordListSchema.parse(readExample());

    const report = checkCopy({ strings: [{ text: "Add a promo code", role: "button" }], appWordList });

    expect(report).toContain("CON-03");
    expect(report).toContain('prefers "Discount code"');
  });
});

describe("the setup guide's shared .mcp.json example", () => {
  it("lists Polish, the Shopify Dev MCP and the shadcn MCP", () => {
    const mcpJson: { mcpServers: Record<string, unknown> } = JSON.parse(readFencedBlock({ language: "json", contains: '"shadcn"' }));

    expect(Object.keys(mcpJson.mcpServers)).toEqual(["polish", "shopify-dev-mcp", "shadcn"]);
  });
});
