import {
  buildAgentPrompt,
  buildUrlInstallCommand,
  readPosDetails,
  SURFACE_LABELS,
  type PosTemplateDetails,
  type TemplateEntry,
} from "./catalogue";
import {
  renderBulletList,
  renderCodeFiles,
  renderExceptions,
  renderSampleCopy,
  type RenderedCodeFile,
  type TemplateCode,
} from "./render-template";

const NO_REGISTRY_COMPONENTS = "None. POS extensions cannot use registry components, Tailwind or CSS.";

function renderExtensionTable(details: PosTemplateDetails): string {
  const rows = details.targets.map(({ target, file }) => `| \`${target}\` | \`${file}\` |`);
  return [
    `- API version: ${details.apiVersion}`,
    `- Minimum POS version: ${details.minimumPosVersion}`,
    "",
    "| Target | File |",
    "| --- | --- |",
    ...rows,
    "",
    `Locale file: \`${details.localeFile}\``,
  ].join("\n");
}

function renderConfigSnippet(details: PosTemplateDetails): string {
  return [
    "Not installed: the Shopify CLI writes shopify.extension.toml with a uid and a handle that must stay. Add these lines to it.",
    "",
    "```toml",
    details.configSnippet,
    "```",
  ].join("\n");
}

function renderNextSteps(entry: TemplateEntry, details: PosTemplateDetails): string {
  const validateLines = details.targets.map(
    ({ target, file }) =>
      `- \`${file}\`: \`validate\` with \`api: "pos-ui"\`, \`version: "${details.apiVersion}"\`, \`extensionTarget: "${target}"\`, the \`conversationId\` from \`learn_shopify_api\` and the code as \`tsx\`.`,
  );
  const checkLines = details.targets.map(
    ({ target, file }) => `- \`${file}\`: \`check_design\` with \`surface: "pos"\` and \`target: "${target}"\`.`,
  );
  return [
    `1. Call the Shopify Dev MCP's \`learn_shopify_api\` with \`api: "pos-ui"\` and \`version: "${details.apiVersion}"\`.`,
    "2. Validate each file with the Dev MCP's `validate`. Fix and validate again until clean.",
    ...validateLines,
    `3. Call \`check_copy\` with \`surface: "pos"\` on every value in \`${details.localeFile}\`, each with its role.`,
    "4. Call `check_design` on each file.",
    ...checkLines,
    '5. Call `get_rules` with `topic: "checklists"` and `surface: "pos"`, and answer both checklists.',
    `6. Fix or justify every flag in the pull request. Check ${entry.name} on a device before release.`,
  ].join("\n");
}

function renderPosCode(code: TemplateCode): string {
  const files: RenderedCodeFile[] = code.files;
  return renderCodeFiles(files);
}

/** The answer of get_template for a POS template. It carries its own `Surface: pos` line, after the title, as the spec orders. */
export function renderPosTemplate(entry: TemplateEntry, code: TemplateCode, galleryOrigin: string): string {
  const details = readPosDetails(entry);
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
    "## Registry components it needs",
    "",
    NO_REGISTRY_COMPONENTS,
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
    "Call get_rules with surface \"pos\" to read each rule. Fix or justify every flag in the pull request.",
    "",
    "## Kept exceptions",
    "",
    renderExceptions(entry),
    "",
    "## Code",
    "",
    renderPosCode(code),
    "## Next steps",
    "",
    renderNextSteps(entry, details),
  ].join("\n");
}
