import { type PosCheck, type PosRawFlag } from "./pos-check";

const OLD_STYLE_MODULES = ["@shopify/ui-extensions-react", "@shopify/ui-extensions/point-of-sale", "react", "react-dom"];
const IMPORT_OF_MODULE = /\bimport\b[^;'"`]*?\bfrom\s*(["'])|\bimport\s*\(?\s*(["'])/g;
// posListTemplate compiles the row templates of s-pos-list, and only this module exports it.
const POS_LIST_TEMPLATE_MODULE = "@shopify/ui-extensions/point-of-sale";
const IMPORT_OF_POS_LIST_TEMPLATE_ONLY = /^import\s*\{\s*posListTemplate\s*,?\s*\}\s*from\s*["']$/;

const FIX_HINT =
  "Write Preact with s-* components on API version 2026-10: import { render } from \"preact\", use onClick, and read the global shopify. Copy a Polish POS template.";

function isOldStyleModule(moduleName: string): boolean {
  return OLD_STYLE_MODULES.some((oldModule) => moduleName === oldModule || moduleName.startsWith(`${oldModule}/`));
}

function toFlag(offset: number, found: string, message: string): PosRawFlag {
  return { ruleId: "POS-TGT-12", offset, found, message, fixHint: FIX_HINT };
}

export const checkOldReactStyle: PosCheck = {
  ruleId: "POS-TGT-12",
  needsTarget: false,
  run: ({ script, tags }): PosRawFlag[] => {
    const importFlags = [...script.code.matchAll(IMPORT_OF_MODULE)].flatMap((match): PosRawFlag[] => {
      const moduleStart = match.index + match[0].length;
      const moduleName = script.literals.find((literal) => literal.start === moduleStart)?.text;
      if (moduleName === undefined || !isOldStyleModule(moduleName)) return [];
      if (moduleName === POS_LIST_TEMPLATE_MODULE && IMPORT_OF_POS_LIST_TEMPLATE_ONLY.test(match[0])) return [];
      return [toFlag(moduleStart, `import from "${moduleName}"`, `"${moduleName}" is the old React style. POS extensions on API version 2026-10 use Preact and s-* components.`)];
    });
    const callFlags = [...script.code.matchAll(/\breactExtension\s*\(/g)].map((match) =>
      toFlag(match.index, "reactExtension(", "reactExtension is the old React style. POS extensions on API version 2026-10 are Preact functions."),
    );
    const attributeFlags = tags.flatMap((tag) =>
      tag.attributes
        .filter((attribute) => attribute.name === "onPress")
        .map((attribute) => toFlag(attribute.offset, "onPress", "onPress is the old React style. s-* components take onClick.")),
    );
    return [...importFlags, ...callFlags, ...attributeFlags];
  },
};
