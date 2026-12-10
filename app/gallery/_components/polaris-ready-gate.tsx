"use client";

import { useEffect, useState, type ReactNode } from "react";

const ELEMENTS_TO_WAIT_FOR = ["s-page", "s-table"];
const GIVE_UP_AFTER_MS = 4000;

// Hides the page until Shopify's script has defined the elements, so nobody sees unstyled markup.
// If the script never loads, show the page anyway after a while instead of leaving it blank.
export function PolarisReadyGate({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const showPage = () => setIsReady(true);
    const timer = setTimeout(showPage, GIVE_UP_AFTER_MS);
    Promise.all(ELEMENTS_TO_WAIT_FOR.map((tagName) => customElements.whenDefined(tagName))).then(showPage);
    return () => clearTimeout(timer);
  }, []);

  return <div className={isReady ? undefined : "invisible"}>{children}</div>;
}
