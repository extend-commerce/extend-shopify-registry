import { type DesignLanguage } from "../check-design/check-design";
import { type DesignFlag } from "../check-design/design-flag";
import { scanScript } from "../check-design/scan-script";
import { createPositionFinder } from "../check-design/source-position";
import { scanJsxTags } from "../check-jsx/scan-jsx-tags";
import { checkExtensionRules, type ExtensionRawFlag } from "./extension-checks";
import { findDeprecatedExtensionTarget, findExtensionTarget, readExtensionTargets } from "./read-extension-targets";

export type ExtensionDesignResult = { flags: DesignFlag[]; skippedNote: string | null };

const TARGET_CHECKS = "the announcement, address autocomplete and full-page checks";

function skippedNote(targetName: string | undefined): string | null {
  if (targetName === undefined) {
    return `No target given, so ${TARGET_CHECKS} were skipped. Pass target, for example purchase.checkout.block.render.`;
  }
  if (findExtensionTarget(targetName)) return null;
  const deprecated = findDeprecatedExtensionTarget(targetName);
  if (deprecated) {
    const replacement = deprecated.replacements.length > 0 ? deprecated.replacements.join(" or ") : "the current target name";
    return `The target "${targetName}" is deprecated. Use ${replacement}.`;
  }
  const known = readExtensionTargets().current.map((target) => target.name).join(", ");
  return `The target "${targetName}" is not one Polish knows, so ${TARGET_CHECKS} were skipped. Known targets: ${known}.`;
}

function locateFlags(code: string, raw: ExtensionRawFlag[]): DesignFlag[] {
  const locate = createPositionFinder(code);
  const seen = new Set<string>();
  return raw
    .filter((item) => {
      const key = `${item.ruleId}:${item.offset}:${item.found}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((first, second) => first.offset - second.offset)
    .map(({ offset, ...item }) => ({ ...item, ...locate(offset) }));
}

/** The checkout and customer account lint rules. A check that needs a target runs only for a current target. */
export function checkExtensionDesign({
  code,
  target,
  language,
}: {
  code: string;
  target?: string;
  language?: DesignLanguage;
}): ExtensionDesignResult {
  if (language === "css") {
    return {
      flags: [
        {
          ruleId: "EXT-TGT-13",
          line: 1,
          column: 1,
          found: "A CSS file",
          message: "Checkout and customer account extensions take no CSS.",
          fixHint: "Delete the file. The merchant's checkout settings draw the brand.",
        },
      ],
      skippedNote: null,
    };
  }
  const raw = checkExtensionRules({ source: code, script: scanScript(code), tags: scanJsxTags(code), targetName: target });
  return { flags: locateFlags(code, raw), skippedNote: skippedNote(target) };
}
