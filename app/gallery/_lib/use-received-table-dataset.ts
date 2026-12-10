"use client";

import { useEffect, useState } from "react";

import { createPreviewReadyMessage, readTableDataMessage, type TableDataset } from "./table-data-messages";

/** The preview side of the channel: asks the gallery page for the pasted rows, then keeps the latest ones. */
export function useReceivedTableDataset(): TableDataset | null {
  const [dataset, setDataset] = useState<TableDataset | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent): void {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const received = readTableDataMessage(event.data);
      if (received) setDataset(received);
    }

    window.addEventListener("message", onMessage);
    window.parent.postMessage(createPreviewReadyMessage(), window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return dataset;
}
