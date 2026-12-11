import { readFileSync } from "node:fs";
import { join } from "node:path";

export type McpSummary = { name: string; job: string };

export type SetupGuide = {
  runPolishCommands: string;
  polishAddCommand: string;
  polishConfigJson: string;
  shopifyDevAddCommand: string;
  shadcnInitCommand: string;
  registryAddCommand: string;
  sharedConfigJson: string;
  agentInstruction: string;
  mcps: McpSummary[];
};

// The setup page is built once, from the project root.
const GUIDE_PATH = join(process.cwd(), "docs", "polish-setup.md");
const FENCED_BLOCK = /^```(\S+)(?: (\S+))?\n([\s\S]*?)^```$/gm;
const MCP_SECTION = /^## 2\. Connect the three MCPs\n([\s\S]*?)(?=^### )/m;
const TABLE_ROW = /^\| (.+?) \| (.+?) \|$/;

// Returns the first match, so the guide keeps the Polish-only JSON above the shared file.
function readBlock(markdown: string, language: string, contains: string): string {
  const blocks = [...markdown.matchAll(FENCED_BLOCK)];
  const block = blocks.find(([, blockLanguage, , body]) => blockLanguage === language && body.includes(contains));
  if (!block) throw new Error(`The setup guide has no ${language} block containing ${JSON.stringify(contains)}`);
  return block[3].trimEnd();
}

function readMcpSummaries(markdown: string): McpSummary[] {
  const section = MCP_SECTION.exec(markdown)?.[1];
  if (!section) throw new Error("The setup guide has no section 2 table of the three MCPs");
  const rows = section.split("\n").flatMap((line) => {
    const match = TABLE_ROW.exec(line);
    return match ? [{ name: match[1], job: match[2] }] : [];
  });
  return rows.filter((row) => row.name !== "MCP" && !row.name.startsWith("---"));
}

/** Throws when the guide no longer holds a block the setup page shows, so a rewritten guide fails the build. */
export function parseSetupGuide(markdown: string): SetupGuide {
  return {
    runPolishCommands: readBlock(markdown, "bash", "git clone"),
    polishAddCommand: readBlock(markdown, "bash", "claude mcp add --transport http polish"),
    polishConfigJson: readBlock(markdown, "json", '"polish"'),
    shopifyDevAddCommand: readBlock(markdown, "bash", "claude mcp add --transport stdio shopify-dev-mcp"),
    shadcnInitCommand: readBlock(markdown, "bash", "shadcn@latest mcp init"),
    registryAddCommand: readBlock(markdown, "bash", "shadcn@latest registry add"),
    sharedConfigJson: readBlock(markdown, "json", '"shadcn"'),
    agentInstruction: readBlock(markdown, "md", "start_here"),
    mcps: readMcpSummaries(markdown),
  };
}

export function readSetupGuide(): SetupGuide {
  return parseSetupGuide(readFileSync(GUIDE_PATH, "utf8"));
}
