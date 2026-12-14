"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { computeFrameScale } from "../_pos/frames/pos-device-frame";

/**
 * Draws a box of a fixed size, shrunk to fit the width the page has and never enlarged. The stand-in and Shopify's screenshot
 * both go through it, so on a phone they shrink by the same factor and stay comparable.
 */
export function FitToWidth({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry?.contentRect.width ?? 0));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const scale = computeFrameScale(availableWidth, width);
  return (
    <div ref={containerRef} className="w-full">
      <div style={{ width: width * scale, height: height * scale }}>
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
      </div>
    </div>
  );
}
