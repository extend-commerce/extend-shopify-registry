import { EXTENSION_API_VERSION, EXTENSION_SURFACE_DESCRIPTIONS, type ExtensionSurface } from "./templates/extension-surface";
import { type Surface } from "./surface";

export type StartHereDefinition = {
  intro: readonly string[];
  workflowSteps: readonly string[];
  componentOrder: readonly string[];
  /** A paragraph after the component order. Admin uses it. Extension surfaces do not. */
  afterComponentOrder?: string;
  mcpSplit: readonly { name: string; job: string }[];
  /** A paragraph after the MCP list. Extension surfaces use it for the Dev MCP telemetry note. */
  afterMcp?: string;
  rules: string;
};

const FLAG_LINE = "Every flag must be fixed or justified in the pull request. A flag is not an optional warning.";

const DEV_MCP_TELEMETRY_NOTE =
  "Published builds of Shopify's Dev MCP send tool inputs and results to Shopify. Its README documents an opt-out: set `OPT_OUT_INSTRUMENTATION=true` or `DO_NOT_TRACK=1` where the server starts, or create an empty `~/.config/shopify-ai-toolkit/opt-out` file.";

const EXTENSION_COMPONENT_ORDER = [
  "The `s-*` component that the target allows. There is nothing else.",
  "No registry components, no Tailwind, no CSS, no HTML elements. Branding comes from the merchant's checkout settings and cannot be overridden.",
] as const;

const VALIDATE_BEFORE_CHECKS =
  "A component or property the target does not allow is caught by the Dev MCP's `validate`, not by Polish. That is why `validate` comes before the checks.";

const POS_COMPONENT_ORDER = [
  "The `s-*` POS component that the target allows. There is nothing else.",
  "No registry components, no Tailwind, no CSS, no HTML elements. Layout comes from properties such as `padding` on `s-box` and `gap` on `s-stack`.",
] as const;

type ExtensionWorkflow = {
  surface: ExtensionSurface;
  /** The words in "no POS extension yet". */
  extensionName: string;
  /** The words after "choose" in the scaffold step. */
  cliChoice: string;
  /** The words after "Answer" in the checklist step, such as "both POS checklists". */
  checklists: string;
  /** How the shadcn line names the surface, such as "POS" or "customer accounts". */
  shadcnSurface: string;
  finalCheck: string;
  /** Inserted after learn_shopify_api. POS has none, so its nine steps stay as they are. */
  readingStep?: string;
  intro: readonly string[];
  rules: string;
};

function extensionWorkflow(input: ExtensionWorkflow): readonly string[] {
  const api = EXTENSION_SURFACE_DESCRIPTIONS[input.surface].devMcpApi;
  return [
    `If the app has no ${input.extensionName} extension yet, scaffold one with the Shopify CLI (\`shopify app generate extension\`, choose ${input.cliChoice}). Do not hand-write \`shopify.extension.toml\`.`,
    `Pick a template. Call list_templates with surface "${input.surface}", then get_template.`,
    `Call the Shopify Dev MCP's \`learn_shopify_api\` with \`api: "${api}"\` and \`version: "${EXTENSION_API_VERSION}"\`. It returns a \`conversationId\` that the other Dev MCP tools need.`,
    ...(input.readingStep === undefined ? [] : [input.readingStep]),
    `Build from the template. Preact and \`s-*\` components only. API version ${EXTENSION_API_VERSION}.`,
    `Validate every file with the Dev MCP's \`validate\`: \`conversationId\` from step 3, \`api: "${api}"\`, \`version: "${EXTENSION_API_VERSION}"\`, the file's exact \`extensionTarget\`, and the code as \`code: [{ content, language: "tsx" }]\`. Fix and validate again until clean.`,
    `Run check_copy on every string (the locale file's values, each with its role) and check_design on every file, with surface "${input.surface}" and the file's target.`,
    `Answer ${input.checklists}. Call get_rules with topic "checklists" and surface "${input.surface}".`,
    "Fix or justify every flag in the pull request.",
    input.finalCheck,
  ];
}

function extensionMcpSplit(shadcnSurface: string): StartHereDefinition["mcpSplit"] {
  return [
    { name: "Shopify Dev MCP", job: "checks your code against Shopify's components, targets and APIs." },
    { name: "shadcn MCP", job: `is optional for ${shadcnSurface}. It can install template files.` },
    { name: "Polish (this MCP)", job: "gives templates, rules and taste." },
  ];
}

function extensionDefinition(input: ExtensionWorkflow): StartHereDefinition {
  return {
    intro: input.intro,
    workflowSteps: extensionWorkflow(input),
    componentOrder: input.surface === "pos" ? POS_COMPONENT_ORDER : EXTENSION_COMPONENT_ORDER,
    mcpSplit: extensionMcpSplit(input.shadcnSurface),
    afterMcp: `A note for the team: ${DEV_MCP_TELEMETRY_NOTE}`,
    rules: input.rules,
  };
}

const ADMIN_DEFINITION: StartHereDefinition = {
  intro: [
    "Polish helps you build Shopify admin app pages that look and read like the admin.",
    FLAG_LINE,
  ],
  workflowSteps: [
    "Pick a template. Call list_templates, then get_template.",
    "Build the page from it.",
    "Run check_copy on every string and check_design on the code.",
    "Answer both checklists. Call get_rules with topic \"checklists\".",
    "Fix every flag, or write the reason in the pull request.",
  ],
  componentOrder: [
    "A Shopify `s-*` component wherever one exists.",
    "A registry component when Shopify has none. Install it through the shadcn MCP.",
    "Tailwind only for layout and small custom pieces, using `--es-*` tokens and never raw colours.",
  ],
  afterComponentOrder:
    "A component found outside Shopify is rebuilt into the registry on Shopify's tokens, and approved, before any app uses it.",
  mcpSplit: [
    { name: "Shopify Dev MCP", job: "checks your code against Shopify's components and APIs." },
    { name: "shadcn MCP", job: "installs registry components." },
    { name: "Polish (this MCP)", job: "gives templates, rules and taste." },
  ],
  rules:
    "Call get_rules with a topic: copy, design, layout, tables, forms, errors, empty states or onboarding. Call it with \"checklists\" for the copy and design questions.",
};

const POS_DEFINITION = extensionDefinition({
  surface: "pos",
  extensionName: "POS",
  cliChoice: "a POS template",
  checklists: "both POS checklists",
  shadcnSurface: "POS",
  finalCheck:
    "Check on a device: run `shopify app dev`, open the Dev Console, and scan the QR code with a phone or tablet that has the POS app signed in to a dev store. The gallery preview is approximate.",
  intro: [
    "Polish helps you build Shopify POS UI extensions that follow Shopify's POS rules and read like Shopify POS.",
    FLAG_LINE,
    "A component with a bad property replaces the whole extension with an error screen on the device. That is why `validate` comes before the checks.",
  ],
  rules:
    'Call get_rules with surface "pos" and a topic: copy, forms, errors, empty states, pos targets, pos components or pos device. Call it with "checklists" for the POS copy and design questions.',
});

const READING_STEP =
  "Before you draw a control, read `shopify.instructions`. Read the result of every cart change (`applyMetafieldChange`, `applyNoteChange`, `applyCartLinesChange`). A failure comes back as `{ type: \"error\" }` and does not throw.";

const CHECKOUT_DEFINITION = extensionDefinition({
  surface: "checkout",
  extensionName: "checkout",
  cliChoice: '"Checkout UI"',
  checklists: "both checkout checklists",
  shadcnSurface: "checkout",
  readingStep: READING_STEP,
  finalCheck:
    "Check it for real: run `shopify app dev`, open the checkout preview link in a dev store, and open the checkout editor.",
  intro: [
    "Polish helps you build Shopify checkout UI extensions that use the `s-*` components the target allows.",
    FLAG_LINE,
    VALIDATE_BEFORE_CHECKS,
  ],
  rules:
    'Call get_rules with surface "checkout" and a topic: copy, forms, errors, extension targets, extension components or extension data. Call it with "checklists" for the checkout copy and design questions.',
});

const CUSTOMER_ACCOUNT_DEFINITION = extensionDefinition({
  surface: "customer-account",
  extensionName: "customer account",
  cliChoice: '"Customer account UI"',
  checklists: "both customer account checklists",
  shadcnSurface: "customer accounts",
  readingStep: READING_STEP,
  finalCheck: "Check it for real: run `shopify app dev` and open the customer account preview link in a dev store.",
  intro: [
    "Polish helps you build Shopify customer account UI extensions that use the `s-*` components the target allows.",
    FLAG_LINE,
    VALIDATE_BEFORE_CHECKS,
  ],
  rules:
    'Call get_rules with surface "customer-account" and a topic: copy, forms, errors, empty states, extension targets, extension components or extension data. Call it with "checklists" for the customer account copy and design questions.',
});

export const START_HERE_BY_SURFACE: Record<Surface, StartHereDefinition> = {
  admin: ADMIN_DEFINITION,
  pos: POS_DEFINITION,
  checkout: CHECKOUT_DEFINITION,
  "customer-account": CUSTOMER_ACCOUNT_DEFINITION,
};
