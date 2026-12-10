"use client";

import { useEffect, useRef, type RefObject } from "react";

import { createTableDataMessage, isPreviewReadyMessage, type TableDataset } from "./table-data-messages";

/**
 * Sends the dataset to the preview iframe whenever it changes, and again whenever the iframe says it
 * is ready, because the iframe reloads when the state switch changes. Only the same origin is trusted.
 */
export function useTableDataSender(iframeRef: RefObject<HTMLIFrameElement | null>, dataset: TableDataset | null): void {
  const datasetRef = useRef(dataset);

  useEffect(() => {
    function send(): void {
      const target = iframeRef.current?.contentWindow;
      if (target && datasetRef.current) target.postMessage(createTableDataMessage(datasetRef.current), window.location.origin);
    }

    function onMessage(event: MessageEvent): void {
      const isFromPreview = event.origin === window.location.origin && event.source === iframeRef.current?.contentWindow;
      if (isFromPreview && isPreviewReadyMessage(event.data)) send();
    }

    datasetRef.current = dataset;
    send();
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [iframeRef, dataset]);
}
