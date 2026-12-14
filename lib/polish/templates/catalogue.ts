import { SURFACES, type Surface } from "../surface";

export const TEMPLATE_SURFACES = SURFACES;

export type TemplateSurface = Surface;

/** How a surface is printed in answers. Admin keeps its old label so admin answers do not change. */
export const SURFACE_LABELS: Record<TemplateSurface, string> = {
  admin: "admin app page",
  pos: "pos",
  checkout: "checkout",
  "customer-account": "customer-account",
};

/** The heading of each surface's group on the gallery index. */
export const SURFACE_HEADINGS: Record<TemplateSurface, string> = {
  admin: "Admin",
  pos: "POS",
  checkout: "Checkout",
  "customer-account": "Customer accounts",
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

/** A capability key in shopify.extension.toml, and why the template turns it on. */
export type ExtensionCapability = {
  capability: string;
  reason: string;
};

/** The targets, locale file and config shared by every extension surface. */
type ExtensionDetailsBase = {
  apiVersion: "2026-10";
  /** `file` is the registry target path of the target's code file. */
  targets: { target: string; file: string }[];
  /** The registry target path of the locale file. */
  localeFile: string;
  /** The targets part of shopify.extension.toml. The CLI writes the rest of the file. */
  configSnippet: string;
};

/** POS is the only extension surface with a minimum app version. */
export type PosExtensionDetails = ExtensionDetailsBase & {
  /** The oldest POS app that draws the components the template uses. */
  minimumPosVersion: string;
};

/**
 * Checkout and customer account. `minimumPosVersion` is `never` so a template for
 * either surface cannot carry a POS version, and a POS template cannot omit its own.
 */
export type CheckoutExtensionDetails = ExtensionDetailsBase & {
  capabilities: ExtensionCapability[];
  /** Access scopes the template needs. Omit when it needs none. */
  accessScopes?: string[];
  minimumPosVersion?: never;
};

export type CustomerAccountExtensionDetails = CheckoutExtensionDetails;

export type ExtensionTemplateDetails = PosExtensionDetails | CheckoutExtensionDetails;

type TemplateEntryBase = {
  /** The name agents pass to get_template. Also the slug in the gallery path. */
  name: string;
  title: string;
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

export type TemplateEntry =
  | (TemplateEntryBase & { surface: "admin" })
  | (TemplateEntryBase & { surface: "pos"; extension: PosExtensionDetails })
  | (TemplateEntryBase & { surface: "checkout"; extension: CheckoutExtensionDetails })
  | (TemplateEntryBase & { surface: "customer-account"; extension: CustomerAccountExtensionDetails });

export function listTemplates(entries: readonly TemplateEntry[], surface?: TemplateSurface): TemplateEntry[] {
  return entries.filter((entry) => surface === undefined || entry.surface === surface);
}

export type TemplateGroup = { surface: TemplateSurface; heading: string; entries: TemplateEntry[] };

/** One group per surface that has templates, in the order of TEMPLATE_SURFACES. */
export function groupTemplatesBySurface(entries: readonly TemplateEntry[]): TemplateGroup[] {
  return TEMPLATE_SURFACES.map((surface) => ({ surface, heading: SURFACE_HEADINGS[surface], entries: listTemplates(entries, surface) })).filter(
    (group) => group.entries.length > 0,
  );
}

export function findTemplate(entries: readonly TemplateEntry[], name: string): TemplateEntry | undefined {
  return entries.find((entry) => entry.name === name);
}

export function describeUnknownTemplate(entries: readonly TemplateEntry[], name: string): string {
  const names = entries.map((entry) => entry.name).join(", ");
  return `Unknown template "${name}". Available templates: ${names}.`;
}

export function buildAgentPrompt(entry: TemplateEntry): string {
  if (entry.surface !== "admin") {
    return `Build this extension from Polish's ${entry.name} template: call get_template with name "${entry.name}" on the Polish MCP, then call start_here with surface "${entry.surface}" and follow it.`;
  }
  return `Build this page from Polish's ${entry.name} template: call get_template with name "${entry.name}" on the Polish MCP, then follow start_here.`;
}

export function buildInstallCommand(codeSource: string): string {
  return `npx shadcn@latest add @extend-shopify/${codeSource}`;
}

/** The install command for a template with no shadcn setup in the app: the built item's URL, which `shadcn add` reads directly. */
export function buildUrlInstallCommand(codeSource: string, origin: string): string {
  return `npx shadcn@latest add ${origin}/r/${codeSource}.json`;
}

export function readPosDetails(entry: Extract<TemplateEntry, { surface: "pos" }>): PosExtensionDetails {
  return entry.extension;
}

export function readExtensionDetails(
  entry: Extract<TemplateEntry, { extension: ExtensionTemplateDetails }>,
): ExtensionTemplateDetails {
  return entry.extension;
}
