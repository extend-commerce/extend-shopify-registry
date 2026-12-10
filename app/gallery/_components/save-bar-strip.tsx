import { type ReactNode } from "react";

// The Shopify admin draws the save bar over its own top bar, which the preview frame doesn't have.
// This strip holds that place, so the stand-in bar covers it when it shows and nothing on the page moves.
export function SaveBarStrip({ children }: { children: ReactNode }) {
  return (
    <>
      <div
        data-testid="save-bar-strip"
        className="flex h-14 items-center justify-center border-b border-dashed border-(color:--es-border) px-4 text-center text-(color:--es-text-secondary)"
      >
        Preview only: in the Shopify admin, the save bar appears here when a value changes
      </div>
      {children}
    </>
  );
}
