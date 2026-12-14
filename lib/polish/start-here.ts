import { START_HERE_BY_SURFACE, type StartHereDefinition } from "./start-here-surfaces";
import { type Surface } from "./surface";

/** Added to the answer for a call with no surface, so an agent sees the other workflows. */
export const OTHER_SURFACES_SECTION = [
  "",
  "## Other surfaces",
  "",
  'POS: call start_here with surface "pos".',
  'Checkout: call start_here with surface "checkout".',
  'Customer accounts: call start_here with surface "customer-account".',
  "",
].join("\n");

function renderNumbered(items: readonly string[]): string {
  return items.map((item, index) => `${index + 1}. ${item}`).join("\n");
}

function renderStartHereDefinition(definition: StartHereDefinition): string {
  const mcpLines = definition.mcpSplit.map((mcp) => `- ${mcp.name} ${mcp.job}`).join("\n");
  return [
    "# Start here",
    "",
    ...definition.intro,
    "",
    "## Workflow",
    "",
    renderNumbered(definition.workflowSteps),
    "",
    "## Component order",
    "",
    renderNumbered(definition.componentOrder),
    ...(definition.afterComponentOrder === undefined ? [] : ["", definition.afterComponentOrder]),
    "",
    "## Which MCP does what",
    "",
    mcpLines,
    ...(definition.afterMcp === undefined ? [] : ["", definition.afterMcp]),
    "",
    "## Rules",
    "",
    definition.rules,
    "",
  ].join("\n");
}

export function renderStartHere(surface: Surface = "admin"): string {
  return renderStartHereDefinition(START_HERE_BY_SURFACE[surface]);
}
