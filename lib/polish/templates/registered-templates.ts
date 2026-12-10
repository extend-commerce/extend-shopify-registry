import { type TemplateEntry } from "./catalogue";
import { DETAIL_PAGE_TEMPLATE } from "./detail-page-template";
import { LIST_PAGE_TEMPLATE } from "./list-page-template";
import { SETTINGS_PAGE_TEMPLATE } from "./settings-page-template";

// Add a new template here, and import its built registry JSON in built-registry.ts.
export const REGISTERED_TEMPLATES: readonly TemplateEntry[] = [
  LIST_PAGE_TEMPLATE,
  DETAIL_PAGE_TEMPLATE,
  SETTINGS_PAGE_TEMPLATE,
];
