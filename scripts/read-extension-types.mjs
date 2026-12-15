import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

/**
 * @typedef {"container" | "span" | "inset" | "translate" | "section" | "ratio"} ValueForm
 * @typedef {object} PropShape
 * @property {"keyword" | "string" | "boolean" | "number" | "object"} kind
 * @property {string[]} values
 * @property {string[]} modifiers
 * @property {number} maxParts
 * @property {boolean} allowsLength
 * @property {ValueForm[]} forms
 * @typedef {object} TagShape
 * @property {Record<string, PropShape>} props
 * @property {string[]} events
 * @property {string[]} slots
 */

const PACKAGE_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../node_modules/@shopify/ui-extensions");
const SURFACES = ["checkout", "customer-account"];
const SKIPPED_FILES = new Set(["components.d.ts", "components-shared.d.ts", "StandardComponents.d.ts", "shared.d.ts"]);
const FRAMEWORK_PROPS = new Set(["children", "key", "ref", "slot"]);
const LENGTH_TEMPLATE = /^\$\{number\}(px|%)$/;
const INSET_LITERAL = /^(?:auto (?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|%))|(?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|%)) auto)$/;
const TRANSLATE_LITERAL = /^translate\((?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|%))(?:, ?(?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|%)))?\)$/;
const TAG_DECLARATION = /declare const tagName\w* = ["'](s-[a-z0-9-]+)["']/;
const PROBE_FILE = path.join(PACKAGE_ROOT, "__polish-extension-probe__.ts");

function componentDirectory(surface) {
  return path.join(PACKAGE_ROOT, "build/ts/surfaces", surface, "components");
}

function listComponentFiles(surface) {
  return fs
    .readdirSync(componentDirectory(surface))
    .filter((file) => file.endsWith(".d.ts") && !SKIPPED_FILES.has(file))
    .sort()
    .map((file) => path.join(componentDirectory(surface), file));
}

/** Every `s-*` tag one surface declares, sorted. */
export function readExtensionTags(surface) {
  const tags = new Set();
  for (const file of listComponentFiles(surface)) {
    const source = fs.readFileSync(file, "utf8");
    const declared = TAG_DECLARATION.exec(source);
    if (declared) tags.add(declared[1]);
    for (const match of source.matchAll(/\[['"](s-[a-z0-9-]+)['"]\]\s*:/g)) tags.add(match[1]);
  }
  return [...tags].sort();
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

function emptyDescription() {
  return {
    keywords: new Set(),
    partWords: new Set(),
    hasString: false,
    hasBoolean: false,
    hasNumber: false,
    hasObject: false,
    hasFunction: false,
    allowsLength: false,
    forms: new Set(),
    maxParts: 1,
    unknownTemplates: new Set(),
  };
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
  else if (member.flags & (ts.TypeFlags.BooleanLike | ts.TypeFlags.Boolean)) description.hasBoolean = true;
  else if (member.flags & ts.TypeFlags.NumberLike) description.hasNumber = true;
  else if (member.getCallSignatures().length > 0) description.hasFunction = true;
  else if (member.isIntersection()) {
    for (const part of member.types) describeMember(checker, part, description);
  } else description.hasObject = true;
}

function describeStringLiteral(value, description) {
  if (INSET_LITERAL.test(value)) {
    description.forms.add("inset");
    return;
  }
  if (TRANSLATE_LITERAL.test(value)) {
    description.forms.add("translate");
    return;
  }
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
    description.allowsLength = true;
    return;
  }
  if (pattern.startsWith("@container")) {
    description.forms.add("container");
    return;
  }
  if (pattern === "span ${number}") {
    description.forms.add("span");
    return;
  }
  if (/^auto \$\{number\}(?:px|%)$/.test(pattern) || /^\$\{number\}(?:px|%) auto$/.test(pattern)) {
    description.forms.add("inset");
    return;
  }
  const translatePart = "(?:\\$\\{number\\}(?:px|%)|0)";
  if (new RegExp(`^translate\\(${translatePart}(?:, ?${translatePart})?\\)$`).test(pattern)) {
    description.forms.add("translate");
    return;
  }
  if (pattern.startsWith("section-${string}")) {
    description.forms.add("section");
    return;
  }
  if (pattern === "${number}" || /^\$\{number\} ?\/ ?\$\{number\}$/.test(pattern)) {
    description.forms.add("ratio");
    return;
  }
  description.unknownTemplates.add(text);
}

function finishDescription(description) {
  if (description.allowsLength) description.keywords.delete("0");
  const keywords = [...description.keywords].sort();
  const keywordSet = new Set(keywords);
  const base = {
    values: description.hasString ? [] : keywords,
    modifiers: description.hasString ? [] : [...description.partWords].filter((word) => !keywordSet.has(word)).sort(),
    maxParts: description.hasString ? 1 : description.maxParts,
    allowsLength: description.hasString ? false : description.allowsLength,
    forms: description.hasString ? [] : [...description.forms].sort(),
  };
  if (description.hasString) return { ...base, kind: "string" };
  if (description.hasObject) return { ...base, kind: "object" };
  if (description.hasBoolean) return { ...base, kind: "boolean" };
  if (description.hasNumber) return { ...base, kind: "number" };
  if (keywords.length > 0 || description.allowsLength || description.forms.size > 0) return { ...base, kind: "keyword" };
  if (description.hasFunction) return { ...base, kind: "object" };
  return { ...base, kind: "string" };
}

function toKebabCase(name) {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function readExports(checker, sourceFile) {
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (!moduleSymbol) return [];
  return checker.getExportsOfModule(moduleSymbol);
}

function readEventNames(checker, sourceFile) {
  const eventsSymbol = readExports(checker, sourceFile).find((symbol) => symbol.name.endsWith("ElementEvents"));
  if (!eventsSymbol) return [];
  return checker
    .getPropertiesOfType(checker.getDeclaredTypeOfSymbol(eventsSymbol))
    .map((symbol) => toEventName(symbol.name))
    .sort();
}

/** The customer account avatar names its events as callbacks, `onLoad`, where every other tag names the DOM event, `load`. */
function toEventName(name) {
  return /^on[A-Z]/.test(name) ? name.slice(2).toLowerCase() : name;
}

function readSlotNames(checker, sourceFile, elementPropertyNames, htmlElementNames) {
  const slotsSymbol = readExports(checker, sourceFile).find((symbol) => symbol.name.endsWith("ElementSlots") || symbol.name.endsWith("Slots"));
  if (slotsSymbol) {
    return checker
      .getPropertiesOfType(checker.getDeclaredTypeOfSymbol(slotsSymbol))
      .map((symbol) => toKebabCase(symbol.name))
      .sort();
  }
  const exports = readExports(checker, sourceFile);
  const jsxSymbol = exports.find((symbol) => symbol.name.endsWith("JSXProps")) ?? exports.find((symbol) => symbol.name.endsWith("Props") && !symbol.name.endsWith("ElementProps"));
  if (!jsxSymbol) return [];
  return checker
    .getPropertiesOfType(checker.getDeclaredTypeOfSymbol(jsxSymbol))
    .map((symbol) => symbol.name)
    .filter((name) => !FRAMEWORK_PROPS.has(name) && !elementPropertyNames.has(name) && !htmlElementNames.has(name) && !/^on[A-Z]/.test(name))
    .map(toKebabCase)
    .sort();
}

/**
 * Props that a tag's `<Name>ElementProps` interface declares, for an element interface that exposes none of its own (only event callbacks). The
 * checkout `s-details` is the one such tag: its element extends only `HTMLElement`, so `open` would otherwise read as a slot.
 * It is not applied to a tag whose element already lists props, because the two lists differ for the form fields.
 */
function readDeclaredElementProps(program, checker, sourceFile) {
  const propsSymbol = readExports(checker, sourceFile).find((symbol) => symbol.name.endsWith("ElementProps") && symbol.name !== "BaseElementProps");
  if (!propsSymbol) return [];
  return checker
    .getPropertiesOfType(checker.getDeclaredTypeOfSymbol(propsSymbol))
    .filter((symbol) => !FRAMEWORK_PROPS.has(symbol.name) && isDeclaredByPackage(program, symbol));
}

function hasCallSignature(type) {
  if (type.getCallSignatures().length > 0) return true;
  const parts = type.isUnion() || type.isIntersection() ? type.types : [];
  return parts.some((part) => hasCallSignature(part));
}

function declaringFile(surface, tag) {
  return listComponentFiles(surface).find((file) => {
    const source = fs.readFileSync(file, "utf8");
    return TAG_DECLARATION.exec(source)?.[1] === tag || source.includes(`['${tag}']`) || source.includes(`["${tag}"]`);
  });
}

/**
 * Props, events and slots for every tag on one surface. Keyword props keep the scale and the
 * template arms (`container`, `span`, `inset`, `translate`) instead of the cartesian product.
 * @param {"checkout" | "customer-account"} surface
 * @returns {Record<string, TagShape>}
 */
export function readExtensionTagShapes(surface) {
  if (!SURFACES.includes(surface)) throw new Error(`Unknown extension surface ${surface}`);
  const files = listComponentFiles(surface);
  const program = createProgram(files, "export type Elements = HTMLElementTagNameMap;\n");
  const checker = program.getTypeChecker();
  const elements = findTypeAlias(program.getSourceFile(PROBE_FILE), checker, "Elements");
  const tags = checker
    .getPropertiesOfType(elements)
    .map((symbol) => symbol.name)
    .filter((name) => name.startsWith("s-"))
    .sort();
  const htmlElementNames = new Set(checker.getPropertiesOfType(checker.getTypeOfSymbol(elements.getProperty("div"))).map((symbol) => symbol.name));
  /** @type {Record<string, TagShape>} */
  const shapes = {};
  const unknownTemplates = [];
  for (const tag of tags) {
    const property = elements.getProperty(tag);
    if (!property) throw new Error(`${surface} is missing ${tag}`);
    const elementType = checker.getTypeOfSymbol(property);
    const file = declaringFile(surface, tag);
    const sourceFile = file ? program.getSourceFile(file) : undefined;
    const own = checker.getPropertiesOfType(elementType).filter((symbol) => isDeclaredByPackage(program, symbol) && !FRAMEWORK_PROPS.has(symbol.name));
    const describeProps = (symbols) => {
      const described = {};
      for (const symbol of symbols) {
        const raw = emptyDescription();
        const members = checker.getNonNullableType(checker.getTypeOfSymbol(symbol));
        const unionMembers = members.isUnion() ? members.types : [members];
        for (const member of unionMembers) describeMember(checker, member, raw);
        for (const template of raw.unknownTemplates) unknownTemplates.push(`${tag}.${symbol.name}: ${template}`);
        if (symbol.name.startsWith("on") && hasCallSignature(checker.getTypeOfSymbol(symbol))) continue;
        described[symbol.name] = finishDescription(raw);
      }
      return described;
    };
    const ownProps = describeProps(own);
    const props = Object.keys(ownProps).length === 0 && sourceFile ? describeProps(readDeclaredElementProps(program, checker, sourceFile)) : ownProps;
    shapes[tag] = {
      props,
      events: sourceFile ? readEventNames(checker, sourceFile) : [],
      slots: sourceFile ? readSlotNames(checker, sourceFile, new Set(Object.keys(props)), htmlElementNames) : [],
    };
  }
  if (unknownTemplates.length > 0) throw new Error(`Unrecognised template literal type in the package:\n${unknownTemplates.join("\n")}`);
  return shapes;
}

function isDirectRun() {
  return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isDirectRun()) {
  const surface = process.argv[2] ?? "checkout";
  const shapes = readExtensionTagShapes(surface);
  const tags = Object.keys(shapes);
  console.log(JSON.stringify({ surface, count: tags.length, tags, shapes }));
}
