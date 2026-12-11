import { describe, expect, it } from "vitest";

import { SITE_NAV_ITEMS, isCurrentNavItem, isHomePath } from "./site-nav-items";

function findCurrentLabels(pathname: string): string[] {
  return SITE_NAV_ITEMS.filter((item) => isCurrentNavItem(item, pathname)).map((item) => item.label);
}

describe("isCurrentNavItem", () => {
  it("marks Templates on the gallery index and on a template page", () => {
    expect(findCurrentLabels("/gallery")).toEqual(["Templates"]);
    expect(findCurrentLabels("/gallery/list-page")).toEqual(["Templates"]);
  });

  it("marks Components on the comparison page, which belongs to it", () => {
    expect(findCurrentLabels("/components")).toEqual(["Components"]);
    expect(findCurrentLabels("/compare")).toEqual(["Components"]);
  });

  it("marks Set up your agent on the setup page", () => {
    expect(findCurrentLabels("/setup")).toEqual(["Set up your agent"]);
  });

  it("marks nothing on the home page, and does not match a path that only starts the same", () => {
    expect(findCurrentLabels("/")).toEqual([]);
    expect(isHomePath("/")).toBe(true);
    expect(findCurrentLabels("/galleryish")).toEqual([]);
  });
});
