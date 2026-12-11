/** The addresses the setup guide writes its commands with. The setup page swaps them for the address it is served from. */
export const GUIDE_MCP_ORIGIN = "http://localhost:3000";
export const GUIDE_REGISTRY_ORIGIN = "https://extend-shopify-registry.vercel.app";

/** Points the guide's local and registry addresses at where the reader is. */
export function applyOrigin(code: string, origin: string): string {
  return code.replaceAll(GUIDE_MCP_ORIGIN, origin).replaceAll(GUIDE_REGISTRY_ORIGIN, origin);
}
