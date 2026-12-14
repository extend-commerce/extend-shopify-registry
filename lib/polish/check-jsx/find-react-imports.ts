import { type ScriptScan } from "../check-design/scan-script";

const IMPORT_OF_MODULE = /\bimport\b[^;'"`]*?\bfrom\s*(["'])|\bimport\s*\(?\s*(["'])/g;

export type ReactImportHit = { offset: number; moduleName: string; importText: string };

const REACT_MODULES = ["react", "react-dom", "@shopify/ui-extensions-react"];

/** Import statements from the React packages, plus any extra modules, and `reactExtension(` calls. */
export function findReactImports(
  script: ScriptScan,
  extraModules: readonly string[] = [],
): { imports: ReactImportHit[]; calls: { offset: number }[] } {
  const moduleNames = [...REACT_MODULES, ...extraModules];
  const imports = [...script.code.matchAll(IMPORT_OF_MODULE)].flatMap((match): ReactImportHit[] => {
    const moduleStart = match.index + match[0].length;
    const moduleName = script.literals.find((literal) => literal.start === moduleStart)?.text;
    if (moduleName === undefined || !isListedModule(moduleName, moduleNames)) return [];
    return [{ offset: moduleStart, moduleName, importText: match[0] }];
  });
  const calls = [...script.code.matchAll(/\breactExtension\s*\(/g)].map((match) => ({ offset: match.index }));
  return { imports, calls };
}

function isListedModule(moduleName: string, names: readonly string[]): boolean {
  return names.some((name) => moduleName === name || moduleName.startsWith(`${name}/`));
}
