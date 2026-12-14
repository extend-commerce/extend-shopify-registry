import { findReactImports } from "../check-jsx/find-react-imports";
import { findMarkupStyleHits } from "../check-jsx/find-markup-style";
import { BOTH_SURFACES, createFlag, type ExtensionCheck } from "./extension-check";

export const checkMarkup: ExtensionCheck = {
  ruleId: "EXT-TGT-13",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags.flatMap((tag) =>
      findMarkupStyleHits(tag).map((hit) =>
        hit.kind === "style-attribute"
          ? createFlag("EXT-TGT-13", hit.offset, hit.name, `The ${hit.name} attribute cannot restyle an s-* component.`, "Remove it. Layout comes from component properties.")
          : createFlag("EXT-TGT-13", hit.offset, `<${hit.name}>`, "Render only s-* elements. The page draws the merchant's brand.", "Replace it with an s-* component."),
      ),
    ),
};

export const checkOldReactStyle: ExtensionCheck = {
  ruleId: "EXT-PRE-01",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ script }) => {
    const found = findReactImports(script);
    const importFlags = found.imports.map((hit) =>
      createFlag("EXT-PRE-01", hit.offset, `import from "${hit.moduleName}"`, `"${hit.moduleName}" is the old React style.`, "Import from preact, and use s-* components."),
    );
    const callFlags = found.calls.map((hit) => createFlag("EXT-PRE-01", hit.offset, "reactExtension(", "reactExtension is the old React style.", "Export a Preact function. Do not call reactExtension."));
    return [...importFlags, ...callFlags];
  },
};
