import { describeMissingForSurface, type Surface } from "./surface";

/** Added to the answer for a call with no surface, so an agent building POS sees where its workflow is. */
export const OTHER_SURFACES_SECTION = '\n## Other surfaces\n\nPOS: call start_here with surface "pos".\n';

const WORKFLOW_STEPS = [
  "Pick a template. Call list_templates, then get_template.",
  "Build the page from it.",
  "Run check_copy on every string and check_design on the code.",
  "Answer both checklists. Call get_rules with topic \"checklists\".",
  "Fix every flag, or write the reason in the pull request.",
] as const;

const COMPONENT_ORDER = [
  "A Shopify `s-*` component wherever one exists.",
  "A registry component when Shopify has none. Install it through the shadcn MCP.",
  "Tailwind only for layout and small custom pieces, using `--es-*` tokens and never raw colours.",
] as const;

const MCP_SPLIT = [
  { name: "Shopify Dev MCP", job: "checks your code against Shopify's components and APIs." },
  { name: "shadcn MCP", job: "installs registry components." },
  { name: "Polish (this MCP)", job: "gives templates, rules and taste." },
] as const;

function renderList(items: readonly string[], marker: (index: number) => string): string {
  return items.map((item, index) => `${marker(index)} ${item}`).join("\n");
}

export function renderStartHere(surface: Surface = "admin"): string {
  if (surface !== "admin") return describeMissingForSurface("workflow", surface);
  const mcpLines = MCP_SPLIT.map((mcp) => `- ${mcp.name} ${mcp.job}`).join("\n");
  return [
    "# Start here",
    "",
    "Polish helps you build Shopify admin app pages that look and read like the admin.",
    "Every flag must be fixed or justified in the pull request. A flag is not an optional warning.",
    "",
    "## Workflow",
    "",
    renderList(WORKFLOW_STEPS, (index) => `${index + 1}.`),
    "",
    "## Component order",
    "",
    renderList(COMPONENT_ORDER, (index) => `${index + 1}.`),
    "",
    "A component found outside Shopify is rebuilt into the registry on Shopify's tokens, and approved, before any app uses it.",
    "",
    "## Which MCP does what",
    "",
    mcpLines,
    "",
    "## Rules",
    "",
    "Call get_rules with a topic: copy, design, layout, tables, forms, errors, empty states or onboarding. Call it with \"checklists\" for the copy and design questions.",
    "",
  ].join("\n");
}
