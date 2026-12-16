import { describe, expect, it } from "vitest";

import { getListTemplatesText, getTemplateText } from "./get-template";

const ORIGIN = "http://polish.test";

describe("getListTemplatesText", () => {
  it("lists the list page with when to use it and its gallery link", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text).toContain("## list-page");
    expect(text).toContain("- When to use: A page that lists one kind of resource");
    expect(text).toContain("- Gallery: http://polish.test/gallery/list-page");
  });

  it("lists the detail page and the settings page", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text).toContain("- Gallery: http://polish.test/gallery/detail-page");
    expect(text).toContain("- Gallery: http://polish.test/gallery/settings-page");
  });
});

describe("getListTemplatesText for a surface", () => {
  it("lists the admin templates for admin and for no surface alike", () => {
    expect(getListTemplatesText(ORIGIN, "admin")).toBe(getListTemplatesText(ORIGIN));
  });
});

describe("getTemplateText", () => {
  const text = getTemplateText("list-page", ORIGIN);

  it("returns the code of every file the registry item installs", () => {
    expect(text).toContain("#### `components/list-page/list-page.tsx`");
    expect(text).toContain("export function ListPage<Row extends TableRow>(");
    expect(text).toContain("#### `components/list-page/list-page-query.ts`");
  });

  it("shows the imports as the app gets them after shadcn add", () => {
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).not.toContain("@/registry/extend-shopify");
  });

  it("names the registry components it needs and how to install them", () => {
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toContain("npx shadcn@latest add @extend-shopify/list-page");
  });

  it("gives notes, sample copy, rule IDs and the kept exceptions", () => {
    expect(text).toContain("## Notes");
    expect(text).toContain("button: Create price list");
    expect(text).toMatch(/## Rules it follows\n\n.*TAB-08/);
    expect(text).toContain("WRD-19:");
  });

  it("includes the optional saved views part with its own install command", () => {
    expect(text).toContain("## Optional part: Saved views");
    expect(text).toContain("npx shadcn@latest add @extend-shopify/list-page-saved-views");
    expect(text).toContain("export function SavedViews(");
  });

  it("throws for a template that does not exist, naming the ones that do", () => {
    expect(() => getTemplateText("checkout", ORIGIN)).toThrow(/Unknown template "checkout".*list-page/);
  });
});

describe("getTemplateText for the pages with a save bar", () => {
  it("shows the save bar and form field imports as the app gets them after shadcn add", () => {
    const text = getTemplateText("settings-page", ORIGIN);

    expect(text).toContain('from "@/hooks/use-save-bar-form"');
    expect(text).toContain('from "@/components/ui/form-fields"');
    expect(text).not.toContain("@/registry/extend-shopify");
  });

  it("names the registry items the detail page needs", () => {
    const text = getTemplateText("detail-page", ORIGIN);

    expect(text).toContain("npx shadcn@latest add @extend-shopify/detail-page");
    expect(text).toContain("- @extend-shopify/save-bar-form");
  });
});

describe("the empty state and onboarding templates", () => {
  it("lists both with their gallery links", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text).toContain("## empty-state");
    expect(text).toContain("- Gallery: http://polish.test/gallery/empty-state");
    expect(text).toContain("## onboarding");
    expect(text).toContain("- Gallery: http://polish.test/gallery/onboarding");
  });

  it("tells an agent when to use the empty state template and when the list page's own is enough", () => {
    const text = getTemplateText("empty-state", ORIGIN);

    expect(text).toContain("export function NothingYetPage(");
    expect(text).toContain("export function NoMatchesPage(");
    expect(text).toContain("The list page already has the nothing yet and no matches states built in");
    expect(text).toMatch(/## Rules it follows\n\n.*EMP-02/);
    expect(text).toContain("npx shadcn@latest add @extend-shopify/empty-state");
  });

  it("gives the import page code, the hook it needs and the drop zone", () => {
    const text = getTemplateText("import-page", ORIGIN);

    expect(text).toContain("export function ImportPage(");
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toContain("s-drop-zone");
    expect(text).toMatch(/## Rules it follows\n\n.*TAB-07/);
    expect(getListTemplatesText(ORIGIN)).toContain("## import-page");
    expect(getListTemplatesText(ORIGIN)).toContain("- Gallery: http://polish.test/gallery/import-page");
  });

  it("gives the onboarding code, the hook it needs and the step limit rule", () => {
    const text = getTemplateText("onboarding", ORIGIN);

    expect(text).toContain("export function OnboardingPage(");
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).not.toContain("@/registry/extend-shopify");
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toMatch(/## Rules it follows\n\n.*ONB-01/);
  });
});

describe("the home page template", () => {
  it("lists it after onboarding, with its gallery link", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text.indexOf("## onboarding")).toBeLessThan(text.indexOf("## home-page"));
    expect(text).toContain("- Gallery: http://polish.test/gallery/home-page");
  });

  it("embeds the onboarding guide and offers theme extension status as an optional part", () => {
    const text = getTemplateText("home-page", ORIGIN);

    expect(text).toContain("export function HomePage(");
    expect(text).toContain('from "../onboarding/setup-guide"');
    expect(text).toContain("- @extend-shopify/onboarding");
    expect(text).toContain("export function ThemeExtensionStatus(");
    expect(text).toContain("shopify.app.extensions()");
    expect(text).toMatch(/## Rules it follows\n\n.*HOM-05/);
  });
});
