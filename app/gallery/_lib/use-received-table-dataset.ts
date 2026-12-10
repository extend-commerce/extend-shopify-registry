"use client";

import { useEffect, useState } from "react";

import { createPreviewReadyMessage, readTableDataMessage, type TableDataset } from "./table-data-messages";

/** The preview side of the channel: asks the gallery page for the pasted rows, then keeps the latest ones. */
export function useReceivedTableDataset(): TableDataset | null {
  const [received, setReceived] = useState<TableDataset | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent): void {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const dataset = readTableDataMessage(event.data);
      if (dataset) setReceived(dataset);
    }

    window.addEventListener("message", onMessage);
    window.parent.postMessage(createPreviewReadyMessage(), window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return received;
}
