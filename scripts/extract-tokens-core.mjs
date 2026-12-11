const MINIMUM_TOKEN_COUNT = 50;
const BUILD_HASH_LENGTH = 5;
const COLOR_PREFIX = "--p-color-";
const BASE_THEME_SELECTOR = ":root{";
const ADMIN_NEXT_THEME_SELECTOR =
  ".p-partial-theme-admin-next,.p-partial-theme-admin-next-light,::part(p-partial-theme-admin-next),::part(p-partial-theme-admin-next-light),:root.p-partial-theme-admin-next,:root.p-partial-theme-admin-next-light{";

/**
 * Every custom property in the bundle carries the first five characters of the
 * build's commit hash as a suffix. The bundle starts with a comment holding
 * the full hash, so read it from there instead of guessing the suffix shape.
 */
export function readBuildHash(bundleSource) {
  const banner = /^\/\*!([0-9a-f]{40})\*\//.exec(bundleSource);
  if (!banner) {
    throw new Error("Bundle has no build hash banner, format may have changed");
  }
  return banner[1].slice(0, BUILD_HASH_LENGTH);
}

/**
 * Keeps the registry's long-standing `--es-*` names stable: Shopify's
 * `bg-surface-*` and `bg-fill-*` colors have always been exposed as
 * `surface-*` and `fill-*`.
 */
export function toRegistryTokenName(shopifyColorName) {
  return shopifyColorName
    .replace(/^bg-surface(?=-|$)/, "surface")
    .replace(/^bg-fill(?=-|$)/, "fill");
}

function findBlockBody(source, selector, themeName) {
  let selectorIndex = source.indexOf(selector);
  // Rules nested in @media or @supports follow a "{". The theme's own top level
  // rule follows the previous rule's "}".
  while (selectorIndex > 0 && source[selectorIndex - 1] !== "}") {
    selectorIndex = source.indexOf(selector, selectorIndex + 1);
  }
  if (selectorIndex < 0) {
    throw new Error(`Bundle has no ${themeName} theme block, format may have changed`);
  }
  const bodyStart = selectorIndex + selector.length;
  const bodyEnd = source.indexOf("}", bodyStart);
  return source.slice(bodyStart, bodyEnd);
}

function readDeclarations(blockBody, hash) {
  const suffix = `-${hash}`;
  const declarations = new Map();
  for (const declaration of splitTopLevel(blockBody, ";")) {
    const separatorIndex = declaration.indexOf(":");
    const property = declaration.slice(0, separatorIndex).trim();
    if (!property.startsWith(COLOR_PREFIX) || !property.endsWith(suffix)) continue;
    declarations.set(
      property.slice(COLOR_PREFIX.length, -suffix.length),
      declaration.slice(separatorIndex + 1).trim()
    );
  }
  return declarations;
}

function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    if (text[index] === "(") depth++;
    if (text[index] === ")") depth--;
    if (text[index] === separator && depth === 0) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function findClosingParenthesis(text, openIndex) {
  let depth = 0;
  for (let index = openIndex; index < text.length; index++) {
    if (text[index] === "(") depth++;
    if (text[index] === ")" && --depth === 0) return index;
  }
  throw new Error(`Unbalanced parentheses in token value: ${text}`);
}

/**
 * `--s-token-*` variables only carry a value in the high-contrast media query.
 * Everywhere else their fallback, the second argument, is the value.
 */
function resolveContrastTokens(value, hash) {
  const opening = new RegExp(`var\\(\\s*--s-token-[a-z0-9-]+-${hash}\\s*,`);
  let resolved = value;
  for (let match = opening.exec(resolved); match; match = opening.exec(resolved)) {
    const openIndex = match.index + "var".length;
    const closeIndex = findClosingParenthesis(resolved, openIndex);
    const fallback = resolved.slice(match.index + match[0].length, closeIndex).trim();
    resolved = resolved.slice(0, match.index) + fallback + resolved.slice(closeIndex + 1);
  }
  return resolved;
}

function toRegistryValue(rawValue, hash) {
  const aliasReference = new RegExp(`var\\(\\s*${COLOR_PREFIX}([a-z0-9-]+?)-${hash}\\s*\\)`, "g");
  return resolveContrastTokens(rawValue, hash)
    .replace(aliasReference, (_whole, name) => `var(--es-${toRegistryTokenName(name)})`)
    .replace(/\s+/g, " ")
    .replace(/,\s*/g, ", ")
    .trim();
}

function findReferencedNames(bundleSource, hash) {
  const reference = new RegExp(`var\\(\\s*${COLOR_PREFIX}([a-z0-9-]+?)-${hash}\\b`, "g");
  return new Set([...bundleSource.matchAll(reference)].map((match) => match[1]));
}

/**
 * Reads the colors of Shopify's default theme, "admin-next", the one
 * polaris-2.js renders unless `globalThis.__shopifyAdminTheme` says "admin".
 * The bundle declares every semantic color twice: a base `:root` block (the
 * classic theme) and an admin-next block that overrides it. Both are merged
 * the way the browser merges them, then cut down to the colors the
 * components or other colors actually reference.
 */
export function extractColorTokens(bundleSource) {
  const hash = readBuildHash(bundleSource);
  const baseColors = readDeclarations(
    findBlockBody(bundleSource, BASE_THEME_SELECTOR, "base"),
    hash
  );
  const adminNextColors = readDeclarations(
    findBlockBody(bundleSource, ADMIN_NEXT_THEME_SELECTOR, "admin-next"),
    hash
  );
  const referencedNames = findReferencedNames(bundleSource, hash);

  const tokens = new Map();
  for (const [name, rawValue] of [...baseColors, ...adminNextColors]) {
    if (!referencedNames.has(name)) continue;
    tokens.set(toRegistryTokenName(name), toRegistryValue(rawValue, hash));
  }

  if (tokens.size < MINIMUM_TOKEN_COUNT) {
    throw new Error(
      `Only ${tokens.size} tokens extracted, bundle format may have changed`
    );
  }
  const leftover = [...tokens.entries()].find(([, value]) => value.includes(`-${hash}`));
  if (leftover) {
    throw new Error(`Token ${leftover[0]} still references a hashed variable: ${leftover[1]}`);
  }
  return { tokens };
}
