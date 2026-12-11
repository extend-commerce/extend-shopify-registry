"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SITE_NAME, SITE_NAV_ITEMS, isCurrentNavItem, isHomePath } from "./site-nav-items";

const LINK_CLASS =
  "rounded-md py-1.5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--es-border-focus)";
const CURRENT_CLASS = "font-(--es-font-weight-bold) text-(color:--es-text)";
const OTHER_CLASS = "text-(color:--es-text-secondary) fine-hover:text-(color:--es-text)";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-(color:--es-border) bg-(--es-surface)">
      <div className="mx-auto flex w-full max-w-[72rem] flex-wrap items-center gap-x-6 gap-y-0 px-6 py-2">
        <Link
          href="/"
          aria-current={isHomePath(pathname) ? "page" : undefined}
          className={`${LINK_CLASS} font-(--es-font-weight-bold)`}
        >
          {SITE_NAME}
        </Link>
        <nav aria-label="Site" className="flex flex-wrap gap-x-5 gap-y-0">
          {SITE_NAV_ITEMS.map((item) => {
            const isCurrent = isCurrentNavItem(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`${LINK_CLASS} ${isCurrent ? CURRENT_CLASS : OTHER_CLASS}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
