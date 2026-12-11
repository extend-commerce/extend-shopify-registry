export type SiteNavItem = { label: string; href: string; sectionPaths: string[] };

export const SITE_NAME = "Extend Shopify";

export const SITE_NAV_ITEMS: SiteNavItem[] = [
  { label: "Components", href: "/components", sectionPaths: ["/components", "/compare"] },
  { label: "Templates", href: "/gallery", sectionPaths: ["/gallery"] },
  { label: "Set up your agent", href: "/setup", sectionPaths: ["/setup"] },
];

function isInsidePath(pathname: string, sectionPath: string): boolean {
  return pathname === sectionPath || pathname.startsWith(`${sectionPath}/`);
}

export function isCurrentNavItem(item: SiteNavItem, pathname: string): boolean {
  return item.sectionPaths.some((sectionPath) => isInsidePath(pathname, sectionPath));
}

export function isHomePath(pathname: string): boolean {
  return pathname === "/";
}
