import {
  buildAgentPrompt,
  buildInstallCommand,
  SURFACE_LABELS,
  type TemplateEntry,
  type TemplatePart,
} from "./catalogue";

export type RenderedCodeFile = { target: string; content: string };

export type TemplateCode = {
  files: RenderedCodeFile[];
  optionalParts: { part: TemplatePart; files: RenderedCodeFile[] }[];
};

export function renderBulletList(items: readonly string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

function pickCodeLanguage(target: string): string {
  return target.endsWith(".json") ? "json" : "tsx";
}

export function renderCodeFiles(files: readonly RenderedCodeFile[]): string {
  return files
    .map((file) => ["#### `" + file.target + "`", "", "```" + pickCodeLanguage(file.target), file.content.trimEnd(), "```", ""].join("\n"))
    .join("\n");
}

export function renderTemplateList(entries: readonly TemplateEntry[], galleryOrigin: string): string {
  const lines = entries.map((entry) =>
    [
      `## ${entry.name}`,
      "",
      `- Title: ${entry.title}`,
      `- Surface: ${SURFACE_LABELS[entry.surface]}`,
      `- When to use: ${entry.whenToUse}`,
      `- Gallery: ${galleryOrigin}${entry.galleryPath}`,
      ...("extension" in entry ? [`- Targets: ${entry.extension.targets.map(({ target }) => target).join(", ")}`] : []),
      "",
    ].join("\n"),
  );
  return ["# Templates", "", "Call get_template with a name to get the code.", "", ...lines].join("\n");
}

export function renderSampleCopy(entry: TemplateEntry): string {
  return renderBulletList(entry.sampleCopy.map((copy) => `${copy.role}: ${copy.text}`));
}

export function renderExceptions(entry: TemplateEntry): string {
  if (entry.keptExceptions.length === 0) return "None.";
  return renderBulletList(entry.keptExceptions.map((exception) => `${exception.ruleId}: ${exception.reason}`));
}

function renderOptionalParts(parts: TemplateCode["optionalParts"]): string[] {
  return parts.flatMap(({ part, files }) => [
    `## Optional part: ${part.title}`,
    "",
    part.whenToUse,
    "",
    `Install: \`${buildInstallCommand(part.codeSource)}\``,
    "",
    renderCodeFiles(files),
  ]);
}

export function renderTemplate(entry: TemplateEntry, code: TemplateCode, galleryOrigin: string): string {
  return [
    `# ${entry.title}`,
    "",
    entry.whenToUse,
    "",
    `Gallery: ${galleryOrigin}${entry.galleryPath}`,
    `Prompt for your agent: ${buildAgentPrompt(entry)}`,
    "",
    "## Registry components it needs",
    "",
    renderBulletList(entry.registryDependencies),
    "",
    `Install: \`${buildInstallCommand(entry.codeSource)}\``,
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
    "Call get_rules to read each rule. Fix or justify every flag in the pull request.",
    "",
    "## Kept exceptions",
    "",
    renderExceptions(entry),
    "",
    "## Code",
    "",
    renderCodeFiles(code.files),
    ...renderOptionalParts(code.optionalParts),
  ].join("\n");
}
