import { type RefObject } from "react";

// A plain frame around the preview: an app name and a nav, like the places an embedded app sits in.
// It is deliberately not a copy of Shopify's admin, and nothing in it is interactive.
export function PreviewFrame({
  src,
  isMobile,
  title,
  navLabel,
  currentNavItem = navLabel,
  iframeRef,
}: {
  src: string;
  isMobile: boolean;
  title: string;
  /** The nav item for the page being previewed. */
  navLabel: string;
  /** The nav item to highlight, when it isn't the page's own (a settings page highlights Settings). */
  currentNavItem?: string;
  iframeRef?: RefObject<HTMLIFrameElement | null>;
}) {
  const navItems = ["Home", navLabel, "Settings"];
  return (
    <div
      data-testid="preview-frame"
      className={`mx-auto flex w-full flex-col overflow-hidden rounded-(--es-popover-radius) bg-(--es-surface) ring-1 ring-(color:--es-border) ${
        isMobile ? "max-w-[23.4375rem]" : ""
      }`}
    >
      <div aria-hidden="true" className="flex h-11 items-center gap-2 border-b border-(color:--es-border-secondary) px-3">
        <span className="size-5 rounded-md bg-(--es-bg-accent)" />
        <span className="font-(--es-font-weight-medium)">Example app</span>
        <span className="ml-auto text-(color:--es-text-secondary)">Preview frame</span>
      </div>
      <div className="flex">
        {isMobile ? null : (
          <ul
            aria-hidden="true"
            className="flex w-44 shrink-0 flex-col gap-0.5 border-r border-(color:--es-border-secondary) bg-(--es-surface-secondary) p-2"
          >
            {navItems.map((item) => (
              <li
                key={`${item}-${navItems.indexOf(item)}`}
                className={`rounded-md px-2 py-1 ${
                  item === currentNavItem
                    ? "bg-(--es-surface-selected) font-(--es-font-weight-medium)"
                    : "text-(color:--es-text-secondary)"
                }`}
              >
                {item}
              </li>
            ))}
          </ul>
        )}
        <iframe
          ref={iframeRef}
          title={title}
          src={src}
          data-testid="preview-iframe"
          className="block h-[42rem] min-w-0 flex-1 border-0 bg-(--es-surface-tertiary)"
        />
      </div>
    </div>
  );
}
