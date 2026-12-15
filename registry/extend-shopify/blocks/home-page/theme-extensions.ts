import { type ShopifyGlobal } from "@shopify/app-bridge-types";

// The return of shopify.app.extensions() in @shopify/app-bridge-types 0.7.5.
// A theme app extension lists each block and embed. A UI extension does not, and is not activation status.
type AppExtension = Awaited<ReturnType<ShopifyGlobal["app"]["extensions"]>>[number];

export type ThemeBlockStatus = {
  id: string;
  name: string;
  /** True when Shopify reports the block or embed as active. */
  isOn: boolean;
  /** True when Shopify reports it unavailable, so the merchant cannot add it. */
  isUnavailable: boolean;
};

type ExtensionActivation = AppExtension["activations"][number];

// The fields shopify.app.extensions() puts on a theme block or embed. UI activations only have a target.
type ThemeActivation = {
  target: "section" | "head" | "body" | "compliance_head";
  handle: string;
  name: string;
  status: "active" | "available" | "unavailable";
  activations: { target: string; themeId: string }[];
};

function isThemeAppExtension(extension: AppExtension): boolean {
  return extension.type === "theme_app_extension";
}

function isThemeActivation(activation: ExtensionActivation): activation is ThemeActivation {
  return "status" in activation;
}

export function summarizeThemeExtensions(extensions: readonly AppExtension[]): ThemeBlockStatus[] {
  return extensions.filter(isThemeAppExtension).flatMap((extension) =>
    // A union of two arrays: copying it makes one array, which filter can narrow.
    [...extension.activations].filter(isThemeActivation).map((activation) => ({
      id: `${extension.handle}/${activation.handle}`,
      name: activation.name,
      isOn: activation.status === "active",
      isUnavailable: activation.status === "unavailable",
    })),
  );
}

/** Read theme app blocks and embeds. Call this from the app and pass the rows to ThemeExtensionStatus. */
export async function loadThemeExtensions(): Promise<ThemeBlockStatus[]> {
  const extensions = await shopify.app.extensions();
  return summarizeThemeExtensions(extensions);
}
