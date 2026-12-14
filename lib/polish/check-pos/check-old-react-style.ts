import { findReactImports } from "../check-jsx/find-react-imports";
import { type PosCheck, type PosRawFlag } from "./pos-check";

// posListTemplate compiles the row templates of s-pos-list, and only this module exports it.
const POS_LIST_TEMPLATE_MODULE = "@shopify/ui-extensions/point-of-sale";
const IMPORT_OF_POS_LIST_TEMPLATE_ONLY = /^import\s*\{\s*posListTemplate\s*,?\s*\}\s*from\s*["']$/;

const FIX_HINT =
  "Write Preact with s-* components on API version 2026-10: import { render } from \"preact\", use onClick, and read the global shopify. Copy a Polish POS template.";

function toFlag(offset: number, found: string, message: string): PosRawFlag {
  return { ruleId: "POS-TGT-12", offset, found, message, fixHint: FIX_HINT };
}

export const checkOldReactStyle: PosCheck = {
  ruleId: "POS-TGT-12",
  needsTarget: false,
  run: ({ script, tags }): PosRawFlag[] => {
    const found = findReactImports(script, [POS_LIST_TEMPLATE_MODULE]);
    const importFlags = found.imports.flatMap((hit): PosRawFlag[] => {
      if (hit.moduleName === POS_LIST_TEMPLATE_MODULE && IMPORT_OF_POS_LIST_TEMPLATE_ONLY.test(hit.importText)) return [];
      return [toFlag(hit.offset, `import from "${hit.moduleName}"`, `"${hit.moduleName}" is the old React style. POS extensions on API version 2026-10 use Preact and s-* components.`)];
    });
    const callFlags = found.calls.map((hit) =>
      toFlag(hit.offset, "reactExtension(", "reactExtension is the old React style. POS extensions on API version 2026-10 are Preact functions."),
    );
    const attributeFlags = tags.flatMap((tag) =>
      tag.attributes
        .filter((attribute) => attribute.name === "onPress")
        .map((attribute) => toFlag(attribute.offset, "onPress", "onPress is the old React style. s-* components take onClick.")),
    );
    return [...importFlags, ...callFlags, ...attributeFlags];
  },
};
