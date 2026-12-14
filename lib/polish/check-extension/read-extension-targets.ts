import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SURFACES_ROOT = join(process.cwd(), "node_modules/@shopify/ui-extensions/build/ts/surfaces");

export type ExtensionTargetKind = "block" | "static" | "full-page" | "runnable";

export type ExtensionTarget = {
  name: string;
  surface: "checkout" | "customer-account";
  kind: ExtensionTargetKind;
  tags: readonly string[];
};

export type DeprecatedExtensionTarget = {
  name: string;
  /** The current target names the package comment says to use. */
  replacements: readonly string[];
};

type TargetTables = {
  current: ExtensionTarget[];
  deprecated: DeprecatedExtensionTarget[];
};

let tables: TargetTables | undefined;

function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2").toLowerCase();
}

function tagsInDirectory(directory: string): Map<string, string> {
  const tags = new Map<string, string>();
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".d.ts"))) {
    const component = file.replace(/\.d\.ts$/, "");
    const text = readFileSync(join(directory, file), "utf8");
    const expected = `s-${kebab(component)}`;
    const declared = [...text.matchAll(/declare const tagName(?:\$\d+)? = "(s-[^"]+)"/g)].map((match) => match[1]);
    if (declared.includes(expected) || text.includes(`['${expected}']`)) tags.set(component, expected);
  }
  return tags;
}

function tagSet(kind: string, checkoutTags: readonly string[], accountTags: readonly string[]): readonly string[] {
  if (kind.includes("RunnableExtension")) return [];
  if (kind.includes("AnyThankYouComponent")) return checkoutTags;
  if (kind.includes("AllowedComponents<'Chat'>")) return ["s-chat"];
  if (kind.includes("AnyCheckoutComponentExcept<'Image' | 'Banner'>")) {
    return checkoutTags.filter((tag) => tag !== "s-announcement" && tag !== "s-image" && tag !== "s-banner");
  }
  if (kind.includes("AnyCheckoutComponent")) return checkoutTags.filter((tag) => tag !== "s-announcement");
  if (kind.includes("StandardComponents")) return accountTags;
  return [];
}

function kindFor(name: string, signature: string, comment: string): ExtensionTargetKind {
  if (signature.includes("RunnableExtension")) return "runnable";
  if (name === "customer-account.page.render" || name === "customer-account.order.page.render") return "full-page";
  if (name.includes(".block.render") || /dynamic extension target/i.test(comment)) return "block";
  return "static";
}

function readMembers(file: string, surface: ExtensionTarget["surface"], checkoutTags: readonly string[], accountTags: readonly string[]): TargetTables {
  const text = readFileSync(file, "utf8");
  const current: ExtensionTarget[] = [];
  const deprecated: DeprecatedExtensionTarget[] = [];
  for (const match of text.matchAll(/\n {4}'([^']+)': ([^\n]+)/g)) {
    const name = match[1];
    const signature = match[2];
    const before = text.slice(Math.max(0, match.index - 2500), match.index);
    const commentStart = before.lastIndexOf("/**");
    const commentBody = commentStart === -1 ? "" : before.slice(commentStart);
    const comment = commentBody.includes("':") ? "" : commentBody;
    const isDeprecated = /@deprecated/.test(comment);
    if (isDeprecated) {
      deprecated.push({ name, replacements: [...comment.matchAll(/Use `([^`]+)` instead/g)].map((found) => found[1]) });
      continue;
    }
    current.push({
      name,
      surface,
      kind: kindFor(name, signature, comment),
      tags: tagSet(signature, checkoutTags, accountTags),
    });
  }
  return { current, deprecated };
}

/** The current targets and the deprecated `Checkout::` names, read from the installed 2026-10 type declarations. */
export function readExtensionTargets(): TargetTables {
  if (tables) return tables;
  const checkoutTags = [...tagsInDirectory(join(SURFACES_ROOT, "checkout/components")).values()].sort();
  const accountTags = [
    ...new Set([
      ...checkoutTags,
      ...tagsInDirectory(join(SURFACES_ROOT, "customer-account/components")).values(),
    ]),
  ].sort();
  const checkout = readMembers(join(SURFACES_ROOT, "checkout/extension-targets.d.ts"), "checkout", checkoutTags, accountTags);
  const accountOrder = readMembers(join(SURFACES_ROOT, "customer-account/extension-targets.d.ts"), "customer-account", checkoutTags, accountTags);
  tables = {
    current: [...checkout.current, ...accountOrder.current],
    deprecated: [...checkout.deprecated, ...accountOrder.deprecated],
  };
  return tables;
}

export function findExtensionTarget(name: string): ExtensionTarget | undefined {
  return readExtensionTargets().current.find((target) => target.name === name);
}

export function findDeprecatedExtensionTarget(name: string): DeprecatedExtensionTarget | undefined {
  return readExtensionTargets().deprecated.find((target) => target.name === name);
}
