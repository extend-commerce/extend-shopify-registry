"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Shopify's screenshot, loaded by URL from the pinned commit. When it cannot load, the same space says so and links to the file,
 * so a reviewer never reads a blank box as "Shopify draws nothing here".
 */
export function ShopifyScreenshot({ url, label, width, height }: { url: string; label: string; width: number; height: number }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [hasFailed, setHasFailed] = useState(false);

  // An image that failed before React attached onError never fires the event again, so look at it once mounted.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setHasFailed(true);
  }, [url]);

  if (hasFailed) {
    return (
      <div role="img" aria-label={label} data-testid="screenshot-fallback" style={{ width, height }} className="grid place-content-center gap-2 border border-dashed border-(color:--es-border) bg-(--es-surface) p-6 text-center">
        <p className="font-(--es-font-weight-medium)">Shopify&apos;s screenshot didn&apos;t load</p>
        <p className="text-(color:--es-text-secondary)">
          The image is on GitHub, not in this repo. Check your connection.
        </p>
        <a className="text-(color:--es-text-link) underline" href={url}>
          Open the image directly
        </a>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- A pinned image on another host, not part of the site.
    <img ref={imageRef} src={url} alt={label} width={width} height={height} data-testid="shopify-screenshot" onError={() => setHasFailed(true)} />
  );
}
