import { type TemplateEntry } from "./catalogue";
import { CREATE_PAGE_TEMPLATE } from "./create-page-template";
import { DETAIL_PAGE_TEMPLATE } from "./detail-page-template";
import { EMPTY_STATE_TEMPLATE } from "./empty-state-template";
import { HOME_PAGE_TEMPLATE } from "./home-page-template";
import { IMPORT_PAGE_TEMPLATE } from "./import-page-template";
import { LIST_PAGE_TEMPLATE } from "./list-page-template";
import { ONBOARDING_TEMPLATE } from "./onboarding-template";
import { REPORT_PAGE_TEMPLATE } from "./report-page-template";
import { SETTINGS_PAGE_TEMPLATE } from "./settings-page-template";

// Add a new template here, and import its built registry JSON in built-registry.ts.
export const REGISTERED_TEMPLATES: readonly TemplateEntry[] = [
  LIST_PAGE_TEMPLATE,
  DETAIL_PAGE_TEMPLATE,
  SETTINGS_PAGE_TEMPLATE,
  EMPTY_STATE_TEMPLATE,
  ONBOARDING_TEMPLATE,
  HOME_PAGE_TEMPLATE,
  CREATE_PAGE_TEMPLATE,
  IMPORT_PAGE_TEMPLATE,
  REPORT_PAGE_TEMPLATE,
];
