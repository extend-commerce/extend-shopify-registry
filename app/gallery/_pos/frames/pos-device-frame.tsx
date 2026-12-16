"use client";

import { useEffect, useRef, useState } from "react";

import { CALIBRATION, type LookMode } from "../look/pos-look-tokens";
import { readColourToken, readDeviceSize, readNumberToken } from "./pos-device";
import type { PosDevice } from "../apis/stand-in-settings";

export const APPROXIMATE_LABEL = "Approximate preview, not the POS app";

export function describeCalibration(calibration: { device: string }): string {
  return `Calibrated against a device: ${calibration.device === "none" ? "no" : calibration.device}`;
}

function readFrameRadius(device: PosDevice): number {
  return readNumberToken(device === "ipad" ? "device.frame-radius-ipad" : "device.frame-radius-iphone");
}

/** The device size scaled down to fit the width the page has, never scaled up. */
export function computeFrameScale(availableWidth: number, frameWidth: number): number {
  if (availableWidth <= 0) return 1;
  return Math.min(1, availableWidth / frameWidth);
}

/**
 * A device frame around the preview iframe, at the device's logical size from the tokens file and scaled with a
 * CSS transform to fit the page. The header says what the preview is and whether anyone has checked it against a device.
 */
export function PosDeviceFrame({ device, mode, src, title }: { device: PosDevice; mode: LookMode; src: string; title: string }) {
  const screen = readDeviceSize(device);
  const bezel = readNumberToken("device.frame-bezel");
  const radius = readFrameRadius(device);
  const frameWidth = screen.width + 2 * bezel;
  const frameHeight = screen.height + 2 * bezel;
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
    <figure data-testid="pos-device-frame" data-device={device} data-mode={mode} data-screen-width={screen.width} data-screen-height={screen.height} className="m-0 flex flex-col gap-2">
      <figcaption className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <span className="font-(--es-font-weight-medium)">{APPROXIMATE_LABEL}</span>
        <span className="text-(color:--es-text-secondary)">{describeCalibration(CALIBRATION)}</span>
      </figcaption>
      <div ref={containerRef} className="w-full">
        <div className="mx-auto" style={{ width: frameWidth * scale, height: frameHeight * scale }}>
          <div style={{ width: frameWidth, height: frameHeight, padding: bezel, borderRadius: radius, background: readColourToken("color.device-frame"), transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <iframe
              title={title}
              src={src}
              data-testid="preview-iframe"
              style={{ display: "block", width: screen.width, height: screen.height, border: 0, borderRadius: radius - bezel, background: readColourToken("color.host-page", mode) }}
            />
          </div>
        </div>
      </div>
    </figure>
  );
}
