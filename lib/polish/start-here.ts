import { type Surface } from "./surface";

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

const POS_API_VERSION = "2026-10";

const POS_WORKFLOW_STEPS = [
  "If the app has no POS extension yet, scaffold one with the Shopify CLI (`shopify app generate extension`, choose a POS template). Do not hand-write `shopify.extension.toml`.",
  'Pick a template. Call list_templates with surface "pos", then get_template.',
  `Call the Shopify Dev MCP's \`learn_shopify_api\` with \`api: "pos-ui"\` and \`version: "${POS_API_VERSION}"\`. It returns a \`conversationId\` that the other Dev MCP tools need.`,
  `Build from the template. Preact and \`s-*\` components only. API version ${POS_API_VERSION}.`,
  `Validate every file with the Dev MCP's \`validate\`: \`conversationId\` from step 3, \`api: "pos-ui"\`, \`version: "${POS_API_VERSION}"\`, the file's exact \`extensionTarget\`, and the code as \`code: [{ content, language: "tsx" }]\`. Fix and validate again until clean.`,
  'Run check_copy on every string (the locale file\'s values, each with its role) and check_design on every file, with surface "pos" and the file\'s target.',
  'Answer both POS checklists. Call get_rules with topic "checklists" and surface "pos".',
  "Fix or justify every flag in the pull request.",
  "Check on a device: run `shopify app dev`, open the Dev Console, and scan the QR code with a phone or tablet that has the POS app signed in to a dev store. The gallery preview is approximate.",
] as const;

const POS_COMPONENT_ORDER = [
  "The `s-*` POS component that the target allows. There is nothing else.",
  "No registry components, no Tailwind, no CSS, no HTML elements. Layout comes from properties such as `padding` on `s-box` and `gap` on `s-stack`.",
] as const;

const POS_MCP_SPLIT = [
  { name: "Shopify Dev MCP", job: "checks your code against Shopify's components, targets and APIs." },
  { name: "shadcn MCP", job: "is optional for POS. It can install template files." },
  { name: "Polish (this MCP)", job: "gives templates, rules and taste." },
] as const;

const POS_TELEMETRY_NOTE =
  "Published builds of Shopify's Dev MCP send tool inputs and results to Shopify. Its README documents an opt-out: set `OPT_OUT_INSTRUMENTATION=true` or `DO_NOT_TRACK=1` where the server starts, or create an empty `~/.config/shopify-ai-toolkit/opt-out` file.";

function renderList(items: readonly string[], marker: (index: number) => string): string {
  return items.map((item, index) => `${marker(index)} ${item}`).join("\n");
}

function renderPosStartHere(): string {
  const mcpLines = POS_MCP_SPLIT.map((mcp) => `- ${mcp.name} ${mcp.job}`).join("\n");
  return [
    "# Start here",
    "",
    "Polish helps you build Shopify POS UI extensions that follow Shopify's POS rules and read like Shopify POS.",
    "Every flag must be fixed or justified in the pull request. A flag is not an optional warning.",
    "A component with a bad property replaces the whole extension with an error screen on the device. That is why `validate` comes before the checks.",
    "",
    "## Workflow",
    "",
    renderList(POS_WORKFLOW_STEPS, (index) => `${index + 1}.`),
    "",
    "## Component order",
    "",
    renderList(POS_COMPONENT_ORDER, (index) => `${index + 1}.`),
    "",
    "## Which MCP does what",
    "",
    mcpLines,
    "",
    `A note for the team: ${POS_TELEMETRY_NOTE}`,
    "",
    "## Rules",
    "",
    'Call get_rules with surface "pos" and a topic: copy, forms, errors, empty states, pos targets, pos components or pos device. Call it with "checklists" for the POS copy and design questions.',
    "",
  ].join("\n");
}

export function renderStartHere(surface: Surface = "admin"): string {
  if (surface === "pos") return renderPosStartHere();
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
