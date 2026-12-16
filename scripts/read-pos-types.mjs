import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

/**
 * @typedef {object} PropShape What one prop's type allows.
 * @property {string[]} keywords Single-word string literals. The unitless length "0" is left out.
 * @property {string[]} modifiers Words that only appear inside multi-word values, such as "safe".
 * @property {boolean} hasString
 * @property {boolean} hasBoolean
 * @property {boolean} hasNumber
 * @property {boolean} hasObject
 * @property {boolean} hasFunction
 * @property {boolean} hasLength Whether the type has a `${number}px` or `${number}%` member.
 * @property {number} maxParts The most words in one literal, 1 when none has several.
 */

/**
 * @typedef {object} TagShape
 * @property {Record<string, PropShape>} props
 * @property {string[]} events Lowercase event names.
 * @property {string[]} slots Slot names in kebab case.
 */

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = path.join(SCRIPT_DIRECTORY, "../node_modules/@shopify/ui-extensions");
const POS_ROOT = path.join(PACKAGE_ROOT, "build/ts/surfaces/point-of-sale");
const COMPONENTS_DIRECTORY = path.join(POS_ROOT, "components");
const SHARED_TYPES_FILE = "components-shared.d.ts";
const TAG_DECLARATION = /declare const tagName = ["'](s-[a-z-]+)["']/;
const PROBE_FILE = path.join(PACKAGE_ROOT, "__polish-probe__.ts");
// Props that every Preact element carries. They are not part of an element's own contract.
const FRAMEWORK_PROPS = new Set(["children", "key", "ref", "slot"]);
const LENGTH_TEMPLATE = /^\$\{number\}(px|%)$/;

function listComponentFiles() {
  return fs
    .readdirSync(COMPONENTS_DIRECTORY)
    .filter((file) => file.endsWith(".d.ts") && file !== SHARED_TYPES_FILE)
    .sort()
    .map((file) => path.join(COMPONENTS_DIRECTORY, file));
}

/** Every `s-*` tag the package's POS component types declare, sorted. */
export function readPosTags() {
  const tags = [];
  for (const file of listComponentFiles()) {
    const match = TAG_DECLARATION.exec(fs.readFileSync(file, "utf8"));
    if (match) tags.push(match[1]);
  }
  return tags.sort();
}

function createProgram(rootFiles, probeSource) {
  const host = ts.createCompilerHost({});
  const readSourceFile = host.getSourceFile.bind(host);
  const hasFile = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  host.getSourceFile = (file, languageVersion, ...rest) =>
    file === PROBE_FILE ? ts.createSourceFile(file, probeSource, languageVersion) : readSourceFile(file, languageVersion, ...rest);
  host.fileExists = (file) => file === PROBE_FILE || hasFile(file);
  host.readFile = (file) => (file === PROBE_FILE ? probeSource : readFile(file));
  return ts.createProgram(
    [PROBE_FILE, ...rootFiles],
    {
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      lib: ["lib.dom.d.ts", "lib.esnext.d.ts"],
      types: [],
    },
    host,
  );
}

function findTypeAlias(sourceFile, checker, name) {
  let found;
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === name) found = node;
  });
  if (!found) throw new Error(`Probe has no type alias ${name}`);
  return checker.getTypeAtLocation(found.name);
}

function isDeclaredByPackage(program, symbol) {
  return (symbol.declarations ?? []).some((declaration) => !program.isSourceFileDefaultLibrary(declaration.getSourceFile()));
}

function readOwnProperties(program, checker, type) {
  return checker.getPropertiesOfType(type).filter((symbol) => isDeclaredByPackage(program, symbol));
}

function describeType(checker, type) {
  const description = {
    keywords: new Set(),
    partWords: new Set(),
    hasString: false,
    hasBoolean: false,
    hasNumber: false,
    hasObject: false,
    hasFunction: false,
    hasLength: false,
    maxParts: 1,
  };
  const members = checker.getNonNullableType(type).isUnion() ? checker.getNonNullableType(type).types : [checker.getNonNullableType(type)];
  for (const member of members) describeMember(checker, member, description);
  return finishDescription(description);
}

function describeMember(checker, member, description) {
  if (member.flags & ts.TypeFlags.StringLiteral) {
    describeStringLiteral(member.value, description);
    return;
  }
  if (member.flags & ts.TypeFlags.TemplateLiteral) {
    describeTemplate(checker.typeToString(member), description);
    return;
  }
  if (member.flags & ts.TypeFlags.String) description.hasString = true;
  else if (member.flags & ts.TypeFlags.BooleanLike) description.hasBoolean = true;
  else if (member.flags & ts.TypeFlags.NumberLike) description.hasNumber = true;
  else if (member.getCallSignatures().length > 0) description.hasFunction = true;
  else description.hasObject = true;
}

function describeStringLiteral(value, description) {
  const words = value.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    description.maxParts = Math.max(description.maxParts, words.length);
    for (const word of words) description.partWords.add(word);
    return;
  }
  if (words.length === 1) description.keywords.add(words[0]);
}

function describeTemplate(text, description) {
  const pattern = text.replace(/^`|`$/g, "");
  if (LENGTH_TEMPLATE.test(pattern)) {
    description.hasLength = true;
    return;
  }
  throw new Error(`Unrecognised template literal type in the package: ${text}`);
}

function finishDescription(description) {
  // "0" is the one unitless length, so it belongs to the length family and is not a keyword.
  if (description.hasLength) description.keywords.delete("0");
  return {
    keywords: [...description.keywords].sort(),
    modifiers: [...description.partWords].filter((word) => !description.keywords.has(word)).sort(),
    hasString: description.hasString,
    hasBoolean: description.hasBoolean,
    hasNumber: description.hasNumber,
    hasObject: description.hasObject,
    hasFunction: description.hasFunction,
    hasLength: description.hasLength,
    maxParts: description.maxParts,
  };
}

function toKebabCase(name) {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function readSlotNames(program, checker, tag, elementPropertyNames) {
  const declaringFile = listComponentFiles().find((file) => TAG_DECLARATION.exec(fs.readFileSync(file, "utf8"))?.[1] === tag);
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(declaringFile));
  const jsxPropsSymbol = checker.getExportsOfModule(moduleSymbol).find((symbol) => symbol.name.endsWith("JSXProps"));
  if (!jsxPropsSymbol) return [];
  const jsxPropsType = checker.getDeclaredTypeOfSymbol(jsxPropsSymbol);
  return checker
    .getPropertiesOfType(jsxPropsType)
    .map((symbol) => symbol.name)
    .filter((name) => !FRAMEWORK_PROPS.has(name) && !elementPropertyNames.has(name))
    .map(toKebabCase)
    .sort();
}

function readEventName(propertyName) {
  return /^on[A-Z]/.test(propertyName) ? propertyName.slice(2).toLowerCase() : null;
}

/**
 * What the package's types say about every POS tag: its props with the values each accepts,
 * the events it fires and the slots it documents. Needs the TypeScript compiler, so it takes a few hundred
 * milliseconds.
 */
export function readPosTagShapes() {
  /** @type {Record<string, TagShape>} */
  const shapes = {};
  const tags = readPosTags();
  const probeSource = "export type Elements = HTMLElementTagNameMap;\n";
  const program = createProgram(listComponentFiles(), probeSource);
  const checker = program.getTypeChecker();
  const elements = findTypeAlias(program.getSourceFile(PROBE_FILE), checker, "Elements");
  for (const tag of tags) {
    const elementType = checker.getTypeOfSymbol(elements.getProperty(tag));
    const own = readOwnProperties(program, checker, elementType).filter((symbol) => !FRAMEWORK_PROPS.has(symbol.name));
    const elementPropertyNames = new Set(own.map((symbol) => symbol.name));
    const props = {};
    const events = [];
    for (const symbol of own) {
      const description = describeType(checker, checker.getTypeOfSymbol(symbol));
      const eventName = description.hasFunction ? readEventName(symbol.name) : null;
      if (eventName) events.push(eventName);
      else props[symbol.name] = description;
    }
    shapes[tag] = { props, events: events.sort(), slots: readSlotNames(program, checker, tag, elementPropertyNames) };
  }
  return shapes;
}

/** Every extension target the package knows, render and data, sorted. */
export function readPosTargets() {
  const targetsFile = path.join(POS_ROOT, "extension-targets.d.ts");
  const program = createProgram([targetsFile], "export {};\n");
  const checker = program.getTypeChecker();
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(targetsFile));
  const targetsSymbol = checker.getExportsOfModule(moduleSymbol).find((symbol) => symbol.name === "ExtensionTargets");
  if (!targetsSymbol) throw new Error("The package no longer exports ExtensionTargets");
  return checker
    .getPropertiesOfType(checker.getDeclaredTypeOfSymbol(targetsSymbol))
    .map((symbol) => symbol.name)
    .sort();
}

/** Every icon name `s-icon` accepts, sorted. */
export function readPosIcons() {
  const iconFile = path.join(COMPONENTS_DIRECTORY, "Icon.d.ts");
  const program = createProgram([iconFile], "export {};\n");
  const checker = program.getTypeChecker();
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(iconFile));
  const iconsSymbol = checker.getExportsOfModule(moduleSymbol).find((symbol) => symbol.name === "SupportedIconNames");
  if (!iconsSymbol) throw new Error("The package no longer exports SupportedIconNames");
  const type = checker.getDeclaredTypeOfSymbol(iconsSymbol);
  const names = type.isUnion() ? type.types : [type];
  return names
    .filter((member) => member.flags & ts.TypeFlags.StringLiteral)
    .map((member) => member.value)
    .sort();
}
