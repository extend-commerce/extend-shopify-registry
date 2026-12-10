// `shadcn add` rewrites imports of registry files to the app's own aliases, so the code an
// agent reads must show the same imports, or it would paste paths that don't exist in the app.
const REGISTRY_IMPORT_ALIASES: readonly { from: string; to: string }[] = [
  { from: "@/registry/extend-shopify/hooks/", to: "@/hooks/" },
  { from: "@/registry/extend-shopify/ui/", to: "@/components/ui/" },
];

export function toInstalledImports(code: string): string {
  return REGISTRY_IMPORT_ALIASES.reduce((current, alias) => current.replaceAll(alias.from, alias.to), code);
}
