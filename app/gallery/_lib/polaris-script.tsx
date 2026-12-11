import Script from "next/script";

// The current 2.x channel. The legacy polaris.js is never loaded.
const POLARIS_SCRIPT_URL = "https://cdn.shopify.com/shopifycloud/polaris-2.js";

export function PolarisScript() {
  return <Script src={POLARIS_SCRIPT_URL} strategy="afterInteractive" />;
}
