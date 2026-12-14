import { type Surface } from "../surface";

/** Every surface except admin. Admin pages are not Shopify UI extensions. */
export const EXTENSION_SURFACES = ["pos", "checkout", "customer-account"] as const satisfies readonly Surface[];

export type ExtensionSurface = (typeof EXTENSION_SURFACES)[number];

export const EXTENSION_API_VERSION = "2026-10";

export type ExtensionSurfaceDescription = {
  /** The `api` argument of the Shopify Dev MCP's `learn_shopify_api` and `validate`. */
  devMcpApi: string;
  /** The line under "Registry components it needs" in a template answer. */
  noRegistryComponents: string;
  /** The second sentence of a template answer's last next step. */
  finalCheck: (templateName: string) => string;
};

/**
 * What differs when one extension renderer speaks for each surface.
 * `devMcpApi` is the `api` name from `@shopify/dev-mcp` 1.19.7, not a guess:
 * `pos-ui`, `polaris-checkout-extensions`, `polaris-customer-account-extensions`.
 */
export const EXTENSION_SURFACE_DESCRIPTIONS: Record<ExtensionSurface, ExtensionSurfaceDescription> = {
  pos: {
    devMcpApi: "pos-ui",
    noRegistryComponents: "None. POS extensions cannot use registry components, Tailwind or CSS.",
    finalCheck: (templateName) => `Check ${templateName} on a device before release.`,
  },
  checkout: {
    devMcpApi: "polaris-checkout-extensions",
    noRegistryComponents:
      "None. Checkout extensions cannot use registry components, Tailwind, CSS or HTML elements. Branding comes from the merchant's checkout settings and cannot be overridden.",
    finalCheck: (templateName) =>
      `Check ${templateName} for real before release: run \`shopify app dev\`, open the checkout preview link in a dev store, and open the checkout editor.`,
  },
  "customer-account": {
    devMcpApi: "polaris-customer-account-extensions",
    noRegistryComponents:
      "None. Customer account extensions cannot use registry components, Tailwind, CSS or HTML elements. Branding comes from the merchant's checkout settings and cannot be overridden.",
    finalCheck: (templateName) =>
      `Check ${templateName} for real before release: run \`shopify app dev\` and open the customer account preview link in a dev store.`,
  },
};
