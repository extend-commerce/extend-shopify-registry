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
