import { readBuiltCodeFiles, type BuiltCodeFile } from "./built-registry";
import { toInstalledImports } from "./templates/installed-code";
import { REGISTERED_TEMPLATES } from "./templates/registered-templates";
import {
  describeUnknownTemplate,
  findTemplate,
  listTemplates,
  type TemplateEntry,
} from "./templates/catalogue";
import { describeMissingForSurface, type Surface } from "./surface";
import { renderExtensionTemplate } from "./templates/render-extension-template";
import { renderTemplate, renderTemplateList, type TemplateCode } from "./templates/render-template";

export function readInstalledFiles(codeSource: string): BuiltCodeFile[] {
  return readBuiltCodeFiles(codeSource).map((file) => ({ ...file, content: toInstalledImports(file.content) }));
}

export function readTemplateCode(entry: TemplateEntry): TemplateCode {
  return {
    files: readInstalledFiles(entry.codeSource),
    optionalParts: entry.optionalParts.map((part) => ({ part, files: readInstalledFiles(part.codeSource) })),
  };
}

export function getListTemplatesText(galleryOrigin: string, surface: Surface = "admin"): string {
  const entries = listTemplates(REGISTERED_TEMPLATES, surface);
  if (entries.length === 0) return describeMissingForSurface("templates", surface);
  return renderTemplateList(entries, galleryOrigin);
}

/** Throws when the name is not a registered template, so the MCP answers with an error. */
export function getTemplateText(name: string, galleryOrigin: string): string {
  const entry = findTemplate(REGISTERED_TEMPLATES, name);
  if (!entry) throw new Error(describeUnknownTemplate(REGISTERED_TEMPLATES, name));
  const code = readTemplateCode(entry);
  if (entry.surface === "admin") return renderTemplate(entry, code, galleryOrigin);
  return renderExtensionTemplate(entry, code, galleryOrigin);
}
