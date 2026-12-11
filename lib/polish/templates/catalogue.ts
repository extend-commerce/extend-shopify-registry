import { SURFACES, type Surface } from "../surface";

export const TEMPLATE_SURFACES = SURFACES;

export type TemplateSurface = Surface;

/** How a surface is printed in answers. Admin keeps its old label so admin answers do not change. */
export const SURFACE_LABELS: Record<TemplateSurface, string> = {
  admin: "admin app page",
  pos: "pos",
};

export const SAMPLE_COPY_ROLES = [
  "heading",
  "button",
  "body",
  "error",
  "placeholder",
  "toast",
  "label",
  "empty state",
] as const;

export type SampleCopyRole = (typeof SAMPLE_COPY_ROLES)[number];

export type TemplatePart = {
  /** Name of the registry item that holds this part's code. */
  codeSource: string;
  title: string;
  whenToUse: string;
};

export type TemplateEntry = {
  /** The name agents pass to get_template. Also the slug in the gallery path. */
  name: string;
  title: string;
  surface: TemplateSurface;
  whenToUse: string;
  notes: string[];
  sampleCopy: { role: SampleCopyRole; text: string }[];
  ruleIds: string[];
  /** A rule the template does not follow, with the reason. Written in the PR and kept here. */
  keptExceptions: { ruleId: string; reason: string }[];
  /** Registry items the template needs besides its own code, as `@extend-shopify/<name>`. */
  registryDependencies: string[];
  galleryPath: string;
  /** Name of the registry:block item that holds the template's code. */
  codeSource: string;
  optionalParts: TemplatePart[];
  /**
   * Set when the template takes the app's own sample rows through fill_table. `sampleTargets` are the
   * template files that hold the sample resource, which fill_table leaves out and replaces with a config.
   */
  fillTable?: { sampleTargets: string[] };
};

export function listTemplates(entries: readonly TemplateEntry[], surface?: TemplateSurface): TemplateEntry[] {
  return entries.filter((entry) => surface === undefined || entry.surface === surface);
}

export function findTemplate(entries: readonly TemplateEntry[], name: string): TemplateEntry | undefined {
  return entries.find((entry) => entry.name === name);
}

export function describeUnknownTemplate(entries: readonly TemplateEntry[], name: string): string {
  const names = entries.map((entry) => entry.name).join(", ");
  return `Unknown template "${name}". Available templates: ${names}.`;
}

export function buildAgentPrompt(entry: TemplateEntry): string {
  return `Build this page from Polish's ${entry.name} template: call get_template with name "${entry.name}" on the Polish MCP, then follow start_here.`;
}

export function buildInstallCommand(codeSource: string): string {
  return `npx shadcn@latest add @extend-shopify/${codeSource}`;
}
