// What the calibration page shows, as plain data: the tokens with their basis, the guessed ones with what each controls,
// and each tag's comparison with Shopify's screenshot. Nothing here touches the browser, so it tests without a page.
import manifest from "../_pos/look/screenshots-manifest.json";
import { DARK_LOOK_TOKENS, type LookToken, POS_LOOK_TOKENS, resolveLookTokens, toCssValue } from "../_pos/look/pos-look-tokens";
import { FORM_SAMPLES } from "./form-samples";
import { LAYOUT_SAMPLES } from "./layout-samples";
import type { TagSample } from "./tag-sample";

export const DEFAULT_CANVAS_INSET = 80;
const SCREENSHOT_DIRECTORY = "packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/";
const COMPONENTS_DIRECTORY = "packages/ui-extensions/src/surfaces/point-of-sale/components/";

export const SHOPIFY_RAW_BASE_URL = `https://raw.githubusercontent.com/${manifest.repository}/${manifest.commit}/`;
const SHOPIFY_BLOB_BASE_URL = `https://github.com/${manifest.repository}/blob/${manifest.commit}/`;

export const PINNED_COMMIT_SHORT = manifest.commit.slice(0, 12);
export const PINNED_BRANCH = manifest.branch;
export const PINNED_REPOSITORY_URL = `https://github.com/${manifest.repository}/tree/${manifest.commit}/`;

export function toScreenshotUrl(fileName: string): string {
  return `${SHOPIFY_RAW_BASE_URL}${SCREENSHOT_DIRECTORY}${fileName}`;
}

/** A link to a file of Shopify's repo at the pinned commit, for a path that starts at the repo root. */
export function toRepositoryFileUrl(repositoryPath: string): string {
  return `${SHOPIFY_BLOB_BASE_URL}${repositoryPath}`;
}

export function toExampleUrl(examplePath: string): string {
  return toRepositoryFileUrl(`${COMPONENTS_DIRECTORY}${examplePath}`);
}

export const TAG_SAMPLES: readonly TagSample[] = [...LAYOUT_SAMPLES, ...FORM_SAMPLES];

/** Every tag that some sample covers, in the order the samples list them. */
export function listCoveredTags(samples: readonly TagSample[] = TAG_SAMPLES): string[] {
  return samples.flatMap((sample) => sample.tags);
}

/** The tags in `expected` that no sample covers, and the tags that samples cover more than once. */
export function findCoverageGaps(expected: readonly string[], samples: readonly TagSample[] = TAG_SAMPLES): { missing: string[]; repeated: string[]; unknown: string[] } {
  const covered = listCoveredTags(samples);
  return {
    missing: expected.filter((tag) => !covered.includes(tag)),
    repeated: covered.filter((tag, index) => covered.indexOf(tag) !== index),
    unknown: covered.filter((tag) => !expected.includes(tag)),
  };
}

export interface TagComparison {
  readonly tag: string;
  /** The sample that draws this tag. */
  readonly sampleName: string;
  readonly hasScreenshot: boolean;
}

/** One line per covered tag, so the page can index them and say which have no Shopify screenshot. */
export function listTagComparisons(samples: readonly TagSample[] = TAG_SAMPLES): TagComparison[] {
  return samples.flatMap((sample) => sample.tags.map((tag) => ({ tag, sampleName: sample.name, hasScreenshot: sample.screenshot !== undefined })));
}

export function toSampleId(name: string): string {
  return `sample-${name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase()}`;
}

/** What the browser side needs to draw one comparison, with the links worked out. */
export interface ComparisonView {
  readonly id: string;
  readonly name: string;
  readonly tags: readonly string[];
  readonly note: string | null;
  readonly html: string;
  readonly isCentered: boolean;
  readonly insetInline: number;
  readonly opens: string | null;
  readonly screenshotUrl: string | null;
  readonly exampleUrl: string | null;
}

export function toComparisonView(sample: TagSample): ComparisonView {
  return {
    id: toSampleId(sample.name),
    name: sample.name,
    tags: sample.tags,
    note: sample.note ?? null,
    html: sample.html,
    isCentered: sample.isCentered ?? false,
    insetInline: sample.insetInline ?? DEFAULT_CANVAS_INSET,
    opens: sample.opens ?? null,
    screenshotUrl: sample.screenshot ? toScreenshotUrl(sample.screenshot) : null,
    exampleUrl: sample.example ? toExampleUrl(sample.example) : null,
  };
}

const GROUP_LABELS: Readonly<Record<string, string>> = {
  color: "Colors",
  space: "Spacing keywords",
  radius: "Corner radii",
  size: "Sizes",
  font: "Type",
  motion: "Motion",
  state: "Pressed, disabled and focus states",
  toast: "Toast",
  grid: "Tile grid",
  modal: "Modal frame",
  icon: "Icon drawing",
  wheel: "Date and time wheels",
  device: "Devices and their frames",
};

/**
 * What each guessed token controls, in the words a reviewer needs to match it to a device screenshot.
 * The first rule that matches wins. A token no rule names is a failure in the test, so a new guess cannot go unexplained.
 */
const TOKEN_ROLES: readonly (readonly [RegExp, string | ((match: RegExpExecArray) => string)])[] = [
  [/^color\.text-subdued$/, "Subdued text: the grey second line of a row."],
  [/^color\.text-strong$/, "Strong text."],
  [/^color\.(success|warning|critical|caution|accent)-(fill|text|border)$/, (match) => `The ${match[2]} of the ${match[1]} tone, on badges and banners${match[1] === "accent" ? " and on an accent tile" : ""}.`],
  [/^color\.shadow$/, "The soft shadow under cards, pickers and modals."],
  [/^color\.host-/, "A color of the host screen around an extension: the page, the cart panel, the checkout bar or the page dots."],
  [/^color\.button-/, "The fill of a critical, warning or caution button."],
  [/^color\.modal-bar-neutral$/, "The top bar of a modal with no tone."],
  [/^color\.scrim$/, "The dark layer behind an open modal."],
  [/^color\.qr-light$/, "The paper of a QR code."],
  [/^color\.field-error-border$/, "The border of a text field that has an error."],
  [/^color\.field-focus-border$/, "The border of a text field that has focus."],
  [/^color\.field-label$/, "The label of a text field."],
  [/^color\.text-area-label$/, "The label of a text area."],
  [/^color\.field-placeholder$/, "The placeholder inside an empty text field."],
  [/^color\.field-details$/, "The details line under a text field."],
  [/^color\.field-fill$/, "The fill of a text field."],
  [/^color\.switch-off-(fill|border)$/, (match) => `The ${match[1]} of the track of a switch that is off.`],
  [/^color\.pressed-fill$/, "The fill of a row while it is pressed."],
  [/^color\.touch-circle$/, "The circle that shows where a finger touches."],
  [/^color\.skeleton$/, "The grey bars of the host chrome that stand in for native text."],
  [/^color\.spinner-/, "A color of the spinner."],
  [/^space\./, "A spacing keyword: the padding or gap that a word such as base or large-100 stands for."],
  [/^size\.badge-/, "The height and side padding of a badge."],
  [/^size\.list-row-min-height$/, "The least height of a row in s-pos-list."],
  [/^size\.tabs?-radius$/, "The corner radius of the tab track and of one tab."],
  [/^size\.modal-padding$/, "The padding inside a modal card."],
  [/^size\.qr-code$/, "The side of a QR code."],
  [/^size\.icon-/, "The side of an icon for one size word."],
  [/^icon\.stroke-width$/, "The line weight of every icon."],
  [/^size\.switch-label-gap$/, "The gap between a switch and its label."],
  [/^size\.stepper-value-width$/, "The width of the number between the stepper buttons."],
  [/^size\.host-/, "The size of a part of the host screen: the status bar, the tab bar or the grey bars that stand in for native text."],
  [/^radius\.checkbox$/, "The corner radius of the square in a multiple choice list."],
  [/^font\.family$/, "The typeface of every element."],
  [/^font\.size-(body|small)$/, "The size of body text, or of small text."],
  [/^font\.size-heading-/, "The size of a heading level."],
  [/^font\.weight-heading-/, "The weight of a heading level."],
  [/^font\.size-tile/, "The size of a tile's heading or subheading."],
  [/^font\.size-modal-title$/, "The size of a modal's title."],
  [/^font\.size-field-label$/, "The size of a field's label."],
  [/^font\.size-picker-/, "A text size in the date picker: the month title, the weekdays, the days or the buttons."],
  [/^font\.size-wheel$/, "The size of the numbers and names on the date and time wheels."],
  [/^font\.size-host-/, "The size of the title or subtitle in the host screen's header."],
  [/^font\.weight-/, "The weight of regular, medium or strong text."],
  [/^font\.line-height$/, "The line height of every text."],
  [/^motion\.loading-duration$/, "How long one turn of the loading animation takes."],
  [/^motion\.fast$/, "How long a quick transition takes."],
  [/^state\.pressed-opacity$/, "How faint a pressed control gets."],
  [/^state\.disabled-opacity$/, "How faint a disabled control gets."],
  [/^state\.focus-width$/, "The width of the focus ring."],
  [/^toast\./, "The toast: its fill, text, corners or distance from the bottom edge."],
  [/^grid\./, "How many tile columns the home grid has on a device."],
  [/^modal\./, "The size of the modal card on an iPad."],
  [/^device\.frame-/, "The gallery's own frame around the preview: the bezel or the corner radius."],
  [/^device\.(ipad|iphone)-/, "The logical screen size of a device."],
];

const UNNAMED_ROLE = "Part of the POS look.";

export function describeTokenRole(name: string): string {
  for (const [pattern, role] of TOKEN_ROLES) {
    const match = pattern.exec(name);
    if (match) return typeof role === "string" ? role : role(match);
  }
  return UNNAMED_ROLE;
}

export function isRoleNamed(name: string): boolean {
  return describeTokenRole(name) !== UNNAMED_ROLE;
}

export function readTokenGroup(name: string): string {
  const prefix = name.split(".")[0] ?? name;
  return GROUP_LABELS[prefix] ?? prefix;
}

export interface TokenView {
  readonly value: string;
  readonly basis: LookToken["basis"];
  readonly source: string;
  readonly note: string | null;
  /** A link to Shopify's image at the pinned commit, for a token measured from one. */
  readonly sourceUrl: string | null;
}

export interface TokenRow {
  readonly name: string;
  readonly group: string;
  readonly role: string;
  readonly light: TokenView;
  /** Absent when the token reads the same in dark mode. */
  readonly dark: TokenView | null;
}

function toTokenView(token: LookToken): TokenView {
  const isImage = token.basis === "measured";
  return {
    value: toCssValue(token.value),
    basis: token.basis,
    source: token.source,
    note: token.note ?? null,
    sourceUrl: isImage ? toRepositoryFileUrl(token.source) : null,
  };
}

/** Every token, with its dark value when dark mode changes it. */
export function listTokenRows(): TokenRow[] {
  const darkTokens = resolveLookTokens("dark");
  return Object.entries(POS_LOOK_TOKENS).map(([name, token]) => ({
    name,
    group: readTokenGroup(name),
    role: describeTokenRole(name),
    light: toTokenView(token),
    dark: name in DARK_LOOK_TOKENS ? toTokenView(darkTokens[name]) : null,
  }));
}

export interface GuessedEntry {
  readonly modes: "light and dark" | "light" | "dark";
  readonly value: string;
  readonly source: string;
}

export interface GuessedRow {
  readonly name: string;
  readonly group: string;
  readonly role: string;
  readonly entries: readonly GuessedEntry[];
}

function toGuessedEntry(modes: GuessedEntry["modes"], token: LookToken): GuessedEntry {
  return { modes, value: toCssValue(token.value), source: token.source };
}

/**
 * Every token that is guessed in at least one mode. A token that dark mode does not change shows once.
 * A token that dark mode overrides shows once per mode that guesses it.
 */
export function listGuessedRows(): GuessedRow[] {
  const lightTokens = resolveLookTokens("light");
  const darkTokens = resolveLookTokens("dark");
  return Object.keys(lightTokens).flatMap((name) => {
    const light = lightTokens[name];
    const dark = darkTokens[name];
    const isOverridden = name in DARK_LOOK_TOKENS;
    const entries: GuessedEntry[] = [];
    if (!isOverridden && light.basis === "guessed") entries.push(toGuessedEntry("light and dark", light));
    if (isOverridden && light.basis === "guessed") entries.push(toGuessedEntry("light", light));
    if (isOverridden && dark.basis === "guessed") entries.push(toGuessedEntry("dark", dark));
    return entries.length === 0 ? [] : [{ name, group: readTokenGroup(name), role: describeTokenRole(name), entries }];
  });
}

export function groupBy<Item>(items: readonly Item[], readGroup: (item: Item) => string): { group: string; items: Item[] }[] {
  const groups = new Map<string, Item[]>();
  for (const item of items) groups.set(readGroup(item), [...(groups.get(readGroup(item)) ?? []), item]);
  return [...groups].map(([group, groupItems]) => ({ group, items: groupItems }));
}
