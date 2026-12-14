import { EXTENSION_SURFACE_DESCRIPTIONS, type ExtensionSurface } from "./extension-surface";
import {
  buildAgentPrompt,
  buildUrlInstallCommand,
  readExtensionDetails,
  SURFACE_LABELS,
  type ExtensionTemplateDetails,
  type TemplateEntry,
} from "./catalogue";
import {
  renderBulletList,
  renderCodeFiles,
  renderExceptions,
  renderSampleCopy,
  type TemplateCode,
} from "./render-template";

type ExtensionEntry = Extract<TemplateEntry, { surface: ExtensionSurface }>;

function renderExtensionTable(details: ExtensionTemplateDetails): string {
  const minimumVersion = "minimumPosVersion" in details ? [`- Minimum POS version: ${details.minimumPosVersion}`] : [];
  const rows = details.targets.map(({ target, file }) => `| \`${target}\` | \`${file}\` |`);
  return [
    `- API version: ${details.apiVersion}`,
    ...minimumVersion,
    "",
    "| Target | File |",
    "| --- | --- |",
    ...rows,
    "",
    `Locale file: \`${details.localeFile}\``,
  ].join("\n");
}

function renderConfigSnippet(details: ExtensionTemplateDetails): string {
  return [
    "Not installed: the Shopify CLI writes shopify.extension.toml with a uid and a handle that must stay. Add these lines to it.",
    "",
    "```toml",
    details.configSnippet,
    "```",
  ].join("\n");
}

function renderCapabilities(details: ExtensionTemplateDetails): string[] {
  if (!("capabilities" in details)) return [];
  const capabilityLines =
    details.capabilities.length === 0
      ? ["None."]
      : details.capabilities.map((item) => `- \`${item.capability}\`: ${item.reason}`);
  const scopeLine =
    details.accessScopes !== undefined && details.accessScopes.length > 0
      ? ["", `Access scopes: ${details.accessScopes.map((scope) => `\`${scope}\``).join(", ")}.`]
      : [];
  return ["## Capabilities", "", ...capabilityLines, ...scopeLine, ""];
}

function renderNextSteps(entry: ExtensionEntry, details: ExtensionTemplateDetails): string {
  const description = EXTENSION_SURFACE_DESCRIPTIONS[entry.surface];
  const validateLines = details.targets.map(
    ({ target, file }) =>
      `- \`${file}\`: \`validate\` with \`api: "${description.devMcpApi}"\`, \`version: "${details.apiVersion}"\`, \`extensionTarget: "${target}"\`, the \`conversationId\` from \`learn_shopify_api\` and the code as \`tsx\`.`,
  );
  const checkLines = details.targets.map(
    ({ target, file }) => `- \`${file}\`: \`check_design\` with \`surface: "${entry.surface}"\` and \`target: "${target}"\`.`,
  );
  return [
    `1. Call the Shopify Dev MCP's \`learn_shopify_api\` with \`api: "${description.devMcpApi}"\` and \`version: "${details.apiVersion}"\`.`,
    "2. Validate each file with the Dev MCP's `validate`. Fix and validate again until clean.",
    ...validateLines,
    `3. Call \`check_copy\` with \`surface: "${entry.surface}"\` on every value in \`${details.localeFile}\`, each with its role.`,
    "4. Call `check_design` on each file.",
    ...checkLines,
    `5. Call \`get_rules\` with \`topic: "checklists"\` and \`surface: "${entry.surface}"\`, and answer both checklists.`,
    `6. Fix or justify every flag in the pull request. ${description.finalCheck(entry.name)}`,
  ].join("\n");
}

/** The answer of get_template for an extension template. POS output stays the text it had before the other extension surfaces. */
export function renderExtensionTemplate(entry: ExtensionEntry, code: TemplateCode, galleryOrigin: string): string {
  const details = readExtensionDetails(entry);
  const description = EXTENSION_SURFACE_DESCRIPTIONS[entry.surface];
  return [
    `# ${entry.title}`,
    "",
    entry.whenToUse,
    "",
    `Surface: ${SURFACE_LABELS[entry.surface]}`,
    `Gallery: ${galleryOrigin}${entry.galleryPath}`,
    `Prompt for your agent: ${buildAgentPrompt(entry)}`,
    "",
    "## Extension",
    "",
    renderExtensionTable(details),
    "",
    renderConfigSnippet(details),
    "",
    ...renderCapabilities(details),
    "## Registry components it needs",
    "",
    description.noRegistryComponents,
    "",
    `Install: \`${buildUrlInstallCommand(entry.codeSource, galleryOrigin)}\``,
    "",
    "## Notes",
    "",
    renderBulletList(entry.notes),
    "",
    "## Sample copy",
    "",
    renderSampleCopy(entry),
    "",
    "## Rules it follows",
    "",
    entry.ruleIds.join(", "),
    "",
    `Call get_rules with surface "${entry.surface}" to read each rule. Fix or justify every flag in the pull request.`,
    "",
    "## Kept exceptions",
    "",
    renderExceptions(entry),
    "",
    "## Code",
    "",
    renderCodeFiles(code.files),
    "## Next steps",
    "",
    renderNextSteps(entry, details),
  ].join("\n");
}
