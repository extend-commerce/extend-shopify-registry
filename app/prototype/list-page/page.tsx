"use client";

/**
 * PROTOTYPE, throwaway. Answers extend-shopify-registry#12: how should the
 * list page template look? Three variants (A resource index, B saved views,
 * C summary first) on /prototype/list-page, switched with ?variant=A|B|C.
 * ?state= swaps the data: data, loading, empty, no-matches, worst-case,
 * one-row, 1000-rows. No persistence, no real mutations.
 */

import { Suspense, useEffect, useState } from "react";
import Script from "next/script";

import { ListPage } from "./list-page";

export default function ListPagePrototype() {
  const [isPolarisReady, setIsPolarisReady] = useState(false);

  // Hide the page until Shopify's script has defined the elements, so the
  // review sees the real layout and not unstyled markup. Inside the admin the
  // script is already loaded and this gate would not exist.
  useEffect(() => {
    customElements.whenDefined("s-table").then(() => setIsPolarisReady(true));
  }, []);

  return (
    <>
      <Script src="https://cdn.shopify.com/shopifycloud/polaris-2.js" />
      <div className={isPolarisReady ? undefined : "invisible"}>
        <Suspense>
          <ListPage />
        </Suspense>
      </div>
    </>
  );
}
