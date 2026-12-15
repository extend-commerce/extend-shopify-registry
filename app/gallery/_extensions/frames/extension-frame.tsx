"use client";

import { useEffect, useRef, useState } from "react";

import { computeFrameScale } from "../../_pos/frames/pos-device-frame";
import { EXTENSION_LOOK_TOKENS } from "../look/extension-look-tokens";
import type { HostWidth } from "../runtime/page-parts";
import { readFrameBorder, readFrameSize } from "./frame-width";

export const APPROXIMATE_FRAME_LABEL = "Approximate preview, not Shopify’s own page";

function readColour(name: "color.border" | "color.page"): string {
  const { value } = EXTENSION_LOOK_TOKENS[name];
  if (typeof value !== "string") throw new Error(`The token ${name} is not a colour.`);
  return value;
}

/**
 * A plain window around the preview iframe, at the chosen width and scaled with a CSS transform to fit the page.
 * The header says what the preview is. No real checkout or account page is drawn here, only stand-ins.
 */
export function ExtensionFrame({ width, src, title }: { width: HostWidth; src: string; title: string }) {
  const size = readFrameSize(width);
  const border = readFrameBorder();
  const frameWidth = size.width + 2 * border;
  const frameHeight = size.height + 2 * border;
  const containerRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry?.contentRect.width ?? 0));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const scale = computeFrameScale(availableWidth, frameWidth);
  return (
    <figure data-testid="extension-frame" data-width={width} data-screen-width={size.width} data-screen-height={size.height} className="m-0 flex flex-col gap-2">
      <figcaption className="font-(--es-font-weight-medium)">{APPROXIMATE_FRAME_LABEL}</figcaption>
      <div ref={containerRef} className="w-full">
        <div className="mx-auto" style={{ width: frameWidth * scale, height: frameHeight * scale }}>
          <div style={{ width: frameWidth, height: frameHeight, border: `${border}px solid ${readColour("color.border")}`, transform: `scale(${scale})`, transformOrigin: "top left", background: readColour("color.page") }}>
            <iframe title={title} src={src} data-testid="preview-iframe" style={{ display: "block", width: size.width, height: size.height, border: 0 }} />
          </div>
        </div>
      </div>
    </figure>
  );
}
