import { readBuiltCodeFiles, type BuiltCodeFile } from "./built-registry";
import { toInstalledImports } from "./templates/installed-code";
import { REGISTERED_TEMPLATES } from "./templates/registered-templates";
import {
  describeUnknownTemplate,
  findTemplate,
  listTemplates,
  type TemplateEntry,
  type TemplateSurface,
} from "./templates/catalogue";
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

export function getListTemplatesText(galleryOrigin: string, surface?: TemplateSurface): string {
  return renderTemplateList(listTemplates(REGISTERED_TEMPLATES, surface), galleryOrigin);
}

/** Throws when the name is not a registered template, so the MCP answers with an error. */
export function getTemplateText(name: string, galleryOrigin: string): string {
  const entry = findTemplate(REGISTERED_TEMPLATES, name);
  if (!entry) throw new Error(describeUnknownTemplate(REGISTERED_TEMPLATES, name));
  return renderTemplate(entry, readTemplateCode(entry), galleryOrigin);
}
