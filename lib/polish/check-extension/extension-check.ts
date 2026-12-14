import { type ScriptScan } from "../check-design/scan-script";
import { type JsxTag } from "../check-jsx/scan-jsx-tags";
import { type ExtensionTarget, type ExtensionTargetSurface } from "./extension-targets";

export type ExtensionRawFlag = {
  ruleId: string;
  offset: number;
  found: string;
  message: string;
  fixHint: string;
};

export type ExtensionCheckContext = {
  source: string;
  /** The source with comments and string bodies blanked, and the string literals. */
  script: ScriptScan;
  tags: JsxTag[];
  surface: ExtensionTargetSurface;
};

type ExtensionCheckBase = {
  ruleId: string;
  /** The surfaces the rule names. A check never runs for another surface. */
  surfaces: readonly ExtensionTargetSurface[];
};

export type ExtensionCheck =
  | (ExtensionCheckBase & { needsTarget: false; run: (context: ExtensionCheckContext) => ExtensionRawFlag[] })
  | (ExtensionCheckBase & { needsTarget: true; run: (context: ExtensionCheckContext, target: ExtensionTarget) => ExtensionRawFlag[] });

export const BOTH_SURFACES = ["checkout", "customer-account"] as const satisfies readonly ExtensionTargetSurface[];
export const CHECKOUT_ONLY = ["checkout"] as const satisfies readonly ExtensionTargetSurface[];
export const CUSTOMER_ACCOUNT_ONLY = ["customer-account"] as const satisfies readonly ExtensionTargetSurface[];

export function createFlag(ruleId: string, offset: number, found: string, message: string, fixHint: string): ExtensionRawFlag {
  return { ruleId, offset, found, message, fixHint };
}

export function hasAttribute(tag: JsxTag, name: string): boolean {
  return tag.attributes.some((attribute) => attribute.name === name);
}

export function hasAncestor(tag: JsxTag, name: string): boolean {
  let parent = tag.parent;
  while (parent) {
    if (parent.name === name) return true;
    parent = parent.parent;
  }
  return false;
}

/** A capitalised tag is the extension's own component, which may render anything. */
export function isCustomComponent(tag: JsxTag): boolean {
  return /^[A-Z]/.test(tag.name);
}

/** Escapes a name for use inside a regular expression. A name may hold `$`. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
