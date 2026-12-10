import { type RefObject } from "react";

const NAV_ITEMS = ["Home", "Price lists", "Settings"];
const CURRENT_NAV_ITEM = "Price lists";

// A plain frame around the preview: an app name and a nav, like the places an embedded app sits in.
// It is deliberately not a copy of Shopify's admin, and nothing in it is interactive.
export function PreviewFrame({
  src,
  isMobile,
  title,
  iframeRef,
}: {
  src: string;
  isMobile: boolean;
  title: string;
  iframeRef?: RefObject<HTMLIFrameElement | null>;
}) {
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
            {NAV_ITEMS.map((item) => (
              <li
                key={item}
                className={`rounded-md px-2 py-1 ${
                  item === CURRENT_NAV_ITEM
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
