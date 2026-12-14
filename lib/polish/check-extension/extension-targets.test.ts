import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  DEPRECATED_EXTENSION_TARGETS,
  EXTENSION_TARGETS,
  findDeprecatedExtensionTarget,
  findExtensionTarget,
  getSurfaceTags,
  type DeprecatedExtensionTarget,
  type ExtensionTargetSurface,
  type ExtensionTarget,
} from "./extension-targets";

// The parser below reads the installed package. It lives here and not in the server code, because the
// deployed server does not ship the package. It only proves that the committed table has not drifted.
const SURFACES_ROOT = join(process.cwd(), "node_modules/@shopify/ui-extensions/build/ts/surfaces");

type InstalledTargets = { current: ExtensionTarget[]; deprecated: DeprecatedExtensionTarget[] };

function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2").toLowerCase();
}

function readTagsInDirectory(directory: string): string[] {
  const tags: string[] = [];
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".d.ts"))) {
    const text = readFileSync(join(directory, file), "utf8");
    const expected = `s-${kebab(file.replace(/\.d\.ts$/, ""))}`;
    const declared = [...text.matchAll(/declare const tagName(?:\$\d+)? = "(s-[^"]+)"/g)].map((match) => match[1]);
    if (declared.includes(expected) || text.includes(`['${expected}']`)) tags.push(expected);
  }
  return tags;
}

function chooseTagSet(signature: string, checkoutTags: readonly string[], accountTags: readonly string[]): readonly string[] {
  if (signature.includes("RunnableExtension")) return [];
  if (signature.includes("AnyThankYouComponent")) return checkoutTags;
  if (signature.includes("AllowedComponents<'Chat'>")) return ["s-chat"];
  if (signature.includes("AnyCheckoutComponentExcept<'Image' | 'Banner'>")) {
    return checkoutTags.filter((tag) => tag !== "s-announcement" && tag !== "s-image" && tag !== "s-banner");
  }
  if (signature.includes("AnyCheckoutComponent")) return checkoutTags.filter((tag) => tag !== "s-announcement");
  if (signature.includes("StandardComponents")) return accountTags;
  return [];
}

function chooseKind(name: string, signature: string, comment: string): ExtensionTarget["kind"] {
  if (signature.includes("RunnableExtension")) return "runnable";
  if (name === "customer-account.page.render" || name === "customer-account.order.page.render") return "full-page";
  if (name.includes(".block.render") || /dynamic extension target/i.test(comment)) return "block";
  return "static";
}

function readTargetFile(file: string, surface: ExtensionTargetSurface, checkoutTags: readonly string[], accountTags: readonly string[]): InstalledTargets {
  const text = readFileSync(file, "utf8");
  const current: ExtensionTarget[] = [];
  const deprecated: DeprecatedExtensionTarget[] = [];
  for (const match of text.matchAll(/\n {4}'([^']+)': ([^\n]+)/g)) {
    const before = text.slice(Math.max(0, match.index - 2500), match.index);
    const commentStart = before.lastIndexOf("/**");
    const commentBody = commentStart === -1 ? "" : before.slice(commentStart);
    const comment = commentBody.includes("':") ? "" : commentBody;
    if (/@deprecated/.test(comment)) {
      deprecated.push({ name: match[1], replacements: [...comment.matchAll(/Use `([^`]+)` instead/g)].map((found) => found[1]) });
      continue;
    }
    current.push({ name: match[1], surface, kind: chooseKind(match[1], match[2], comment), tags: chooseTagSet(match[2], checkoutTags, accountTags) });
  }
  return { current, deprecated };
}

function readInstalledTargets(): InstalledTargets {
  const checkoutTags = readTagsInDirectory(join(SURFACES_ROOT, "checkout/components")).sort();
  const accountTags = [...new Set([...checkoutTags, ...readTagsInDirectory(join(SURFACES_ROOT, "customer-account/components"))])].sort();
  const checkout = readTargetFile(join(SURFACES_ROOT, "checkout/extension-targets.d.ts"), "checkout", checkoutTags, accountTags);
  const account = readTargetFile(join(SURFACES_ROOT, "customer-account/extension-targets.d.ts"), "customer-account", checkoutTags, accountTags);
  return { current: [...checkout.current, ...account.current], deprecated: [...checkout.deprecated, ...account.deprecated] };
}

function sortByName<Item extends { name: string }>(items: readonly Item[]): Item[] {
  return [...items].sort((first, second) => first.name.localeCompare(second.name));
}

describe("the committed extension target table against the installed @shopify/ui-extensions", () => {
  const installed = readInstalledTargets();

  it("lists the same current targets, with the same kind, surface and allowed tags", () => {
    const describeTarget = (target: ExtensionTarget) => ({ ...target, tags: [...target.tags].sort() });

    expect(sortByName(EXTENSION_TARGETS).map(describeTarget)).toEqual(sortByName(installed.current).map(describeTarget));
  });

  it("lists the same deprecated Checkout:: names and the current targets that replace them", () => {
    expect(sortByName(DEPRECATED_EXTENSION_TARGETS)).toEqual(sortByName(installed.deprecated));
  });

  it("knows the same tags per surface", () => {
    const checkoutTags = readTagsInDirectory(join(SURFACES_ROOT, "checkout/components")).sort();
    const accountTags = [...new Set([...checkoutTags, ...readTagsInDirectory(join(SURFACES_ROOT, "customer-account/components"))])].sort();

    expect([...getSurfaceTags("checkout")].sort()).toEqual(checkoutTags);
    expect([...getSurfaceTags("customer-account")].sort()).toEqual(accountTags);
  });
});

describe("the extension targets", () => {
  it("include the checkout block, the thank-you announcement and the address targets", () => {
    expect(findExtensionTarget("purchase.checkout.block.render")?.tags).not.toContain("s-announcement");
    expect(findExtensionTarget("purchase.thank-you.announcement.render")?.tags).toContain("s-announcement");
    expect(findExtensionTarget("purchase.address-autocomplete.suggest")?.tags).toEqual([]);
    expect(findExtensionTarget("purchase.address-autocomplete.format-suggestion")?.kind).toBe("runnable");
  });

  it("give every customer account target the page tag, and the full pages their kind", () => {
    const page = findExtensionTarget("customer-account.page.render");

    expect(page?.kind).toBe("full-page");
    expect(page?.tags).toContain("s-page");
    expect(page?.tags).toContain("s-customer-account-action");
    expect(findExtensionTarget("customer-account.order-status.block.render")?.kind).toBe("block");
  });

  it("answer a deprecated Checkout:: name with the current target", () => {
    expect(findDeprecatedExtensionTarget("Checkout::Dynamic::Render")?.replacements).toEqual(["purchase.checkout.block.render"]);
    expect(EXTENSION_TARGETS.some((target) => target.name.startsWith("Checkout::"))).toBe(false);
  });

  it("do not list the same target twice", () => {
    const names = EXTENSION_TARGETS.map((target) => target.name);

    expect(new Set(names).size).toBe(names.length);
  });
});
