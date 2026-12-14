import { readFileSync } from "node:fs";
import { join } from "node:path";

export type McpSummary = { name: string; job: string };

export type PosSection = {
  /** The paragraph under the section heading that says what POS is and what to pass. */
  intro: string;
  /** The Shopify Dev MCP steps, each as written, with inline code marked by backticks. */
  devMcpSteps: string[];
  /** The note that published builds of the Dev MCP send data to Shopify, and how to opt out. */
  telemetryNote: string;
};

export type ExtensionSection = {
  intro: string;
  devMcpSteps: string[];
};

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
  pos: PosSection;
  checkout: ExtensionSection;
  customerAccount: ExtensionSection;
};

// The setup page is built once, from the project root.
const GUIDE_PATH = join(process.cwd(), "docs", "polish-setup.md");
const FENCED_BLOCK = /^```(\S+)(?: (\S+))?\n([\s\S]*?)^```$/gm;
const MCP_SECTION = /^## 2\. Connect the three MCPs\n([\s\S]*?)(?=^### )/m;
const TABLE_ROW = /^\| (.+?) \| (.+?) \|$/;
const POS_SECTION = /^## 6\. Build for POS\n\n([^\n]+)\n([\s\S]*?)(?=^## |(?![\s\S]))/m;
const NUMBERED_STEP = /^\d+\. (.+)$/gm;
const TELEMETRY_HEADING = /^### The Dev MCP sends data to Shopify\n\n([^\n]+)$/m;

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

function readExtensionSection(markdown: string, heading: string, label: string): ExtensionSection {
  const section = new RegExp(`^## ${heading}\\n\\n([^\\n]+)\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(markdown);
  if (!section) throw new Error(`The setup guide has no section for ${label}`);
  const devMcpSteps = [...section[2].matchAll(NUMBERED_STEP)].map((step) => step[1]);
  if (devMcpSteps.length === 0) throw new Error(`The ${label} section of the setup guide has no numbered Dev MCP steps`);
  return { intro: section[1], devMcpSteps };
}

function readPosSection(markdown: string): PosSection {
  const section = POS_SECTION.exec(markdown);
  if (!section) throw new Error("The setup guide has no section 6 for POS");
  const devMcpSteps = [...section[2].matchAll(NUMBERED_STEP)].map((step) => step[1]);
  const telemetryNote = TELEMETRY_HEADING.exec(section[2])?.[1];
  if (devMcpSteps.length === 0) throw new Error("The POS section of the setup guide has no numbered Dev MCP steps");
  if (!telemetryNote) throw new Error("The POS section of the setup guide has no note about the Dev MCP sending data to Shopify");
  return { intro: section[1], devMcpSteps, telemetryNote };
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
    pos: readPosSection(markdown),
    checkout: readExtensionSection(markdown, "7\\. Build for checkout", "checkout"),
    customerAccount: readExtensionSection(markdown, "8\\. Build for customer accounts", "customer accounts"),
  };
}

export function readSetupGuide(): SetupGuide {
  return parseSetupGuide(readFileSync(GUIDE_PATH, "utf8"));
}
