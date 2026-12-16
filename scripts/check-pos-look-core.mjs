// The pure part of check-pos-look.mjs: what changed between the screenshot manifest and Shopify's current screenshots,
// and how that reads in the terminal. Nothing here touches the network, so it tests without stubs.

/**
 * @typedef {{ path: string, sha: string }} ScreenshotEntry A screenshot's path from the repo root and its git blob SHA.
 * @typedef {{ path: string, pinnedSha: string, currentSha: string }} ChangedScreenshot
 * @typedef {{ changed: ChangedScreenshot[], removed: string[], added: string[] }} ScreenshotComparison
 */

const SHORT_SHA_LENGTH = 7;

function toShaByPath(entries) {
  return new Map(entries.map((entry) => [entry.path, entry.sha]));
}

/**
 * Compares the screenshots a measured look token came from with what Shopify has now.
 * A manifest screenshot with another SHA is `changed`. One that is gone is `removed`.
 * A screenshot in the current folder that was not in the folder at the pinned commit is `added`.
 *
 * @param {{ manifestScreenshots: ScreenshotEntry[], pinnedEntries: ScreenshotEntry[], currentEntries: ScreenshotEntry[] }} input
 * @returns {ScreenshotComparison}
 */
export function compareScreenshots({ manifestScreenshots, pinnedEntries, currentEntries }) {
  const currentShaByPath = toShaByPath(currentEntries);
  const pinnedPaths = new Set(pinnedEntries.map((entry) => entry.path));
  const changed = [];
  const removed = [];
  for (const { path, sha } of manifestScreenshots) {
    const currentSha = currentShaByPath.get(path);
    if (currentSha === undefined) removed.push(path);
    else if (currentSha !== sha) changed.push({ path, pinnedSha: sha, currentSha });
  }
  const added = currentEntries.map((entry) => entry.path).filter((path) => !pinnedPaths.has(path));
  return { changed, removed, added: added.sort() };
}

/**
 * Manifest entries that disagree with the tree at the pinned commit. A manifest edited by hand, or re-pinned
 * without its SHAs, would otherwise report changes that Shopify never made, or hide ones it did.
 *
 * @param {{ manifestScreenshots: ScreenshotEntry[], pinnedEntries: ScreenshotEntry[] }} input
 * @returns {string[]} One sentence per entry that does not match.
 */
export function findManifestMismatches({ manifestScreenshots, pinnedEntries }) {
  const pinnedShaByPath = toShaByPath(pinnedEntries);
  return manifestScreenshots.flatMap(({ path, sha }) => {
    const pinnedSha = pinnedShaByPath.get(path);
    if (pinnedSha === undefined) return [`${path} is in the manifest but not in the pinned commit.`];
    return pinnedSha === sha ? [] : [`${path} has SHA ${sha} in the manifest but ${pinnedSha} in the pinned commit.`];
  });
}

/**
 * The folder every manifest screenshot sits in, with a trailing slash.
 *
 * @param {ScreenshotEntry[]} manifestScreenshots
 * @returns {string}
 * @throws When the manifest is empty or its screenshots sit in more than one folder.
 */
export function readScreenshotDirectory(manifestScreenshots) {
  const directories = new Set(manifestScreenshots.map(({ path }) => path.slice(0, path.lastIndexOf("/") + 1)));
  const [directory] = directories;
  if (directories.size !== 1 || !directory) throw new Error("The manifest must list screenshots from exactly one folder.");
  return directory;
}

/** Turns the entries of a tree fetched for the screenshot folder into entries with paths from the repo root. */
export function toScreenshotEntries(directory, treeEntries) {
  return treeEntries.filter((entry) => entry.type === "blob").map((entry) => ({ path: `${directory}${entry.path}`, sha: entry.sha }));
}

function shorten(sha) {
  return sha.slice(0, SHORT_SHA_LENGTH);
}

function listPaths(heading, paths) {
  return paths.length === 0 ? [] : [`${heading} (${paths.length})`, ...paths.map((path) => `  ${path}`)];
}

/**
 * @param {{ repository: string, branch: string, pinnedCommit: string, currentCommit: string, manifestCount: number, comparison: ScreenshotComparison, mismatches: string[] }} input
 * @returns {{ lines: string[], hasFindings: boolean }}
 */
export function formatReport({ repository, branch, pinnedCommit, currentCommit, manifestCount, comparison, mismatches }) {
  const { changed, removed, added } = comparison;
  const hasFindings = changed.length + removed.length + added.length + mismatches.length > 0;
  const lines = [
    `POS screenshot check against ${repository}, branch ${branch}.`,
    `Manifest: ${manifestCount} screenshots, pinned at ${pinnedCommit.slice(0, 12)}.`,
    `Branch now: ${currentCommit.slice(0, 12)}.`,
    "",
    ...listPaths("Manifest problems", mismatches),
    ...listPaths(
      "Changed screenshots",
      changed.map(({ path, pinnedSha, currentSha }) => `${path} (${shorten(pinnedSha)} to ${shorten(currentSha)})`),
    ),
    ...listPaths("Removed screenshots", removed),
    ...listPaths("Added screenshots", added),
  ];
  if (!hasFindings) {
    lines.push(`No changes. All ${manifestCount} manifest screenshots are the same as at the pinned commit, and none was added.`);
    return { lines, hasFindings };
  }
  lines.push("", "A changed or removed screenshot means the look changed: measure it again. Then update the manifest SHAs and the pinned commit.");
  if (added.length > 0) lines.push("An added screenshot is new since the pinned commit: look at it, and measure it if it shows a component the previewer draws.");
  return { lines, hasFindings };
}

/** The ways the check can fail to look at Shopify's repo. The CLI prints the message and exits with a code for "could not check". */
export class CheckUnavailableError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "CheckUnavailableError";
  }
}

/**
 * @param {{ status: number, rateLimitRemaining: string | null, rateLimitReset: string | null, retryAfter: string | null, message: string }} response
 * @returns {boolean} Whether GitHub refused the call because of its rate limit.
 */
export function isRateLimitResponse({ status, rateLimitRemaining, retryAfter, message }) {
  if (status !== 403 && status !== 429) return false;
  return rateLimitRemaining === "0" || retryAfter !== null || /rate limit/i.test(message);
}

/** @param {string | null} resetSeconds The X-RateLimit-Reset header: epoch seconds. */
export function describeRateLimitReset(resetSeconds) {
  const seconds = Number(resetSeconds);
  if (!resetSeconds || !Number.isFinite(seconds)) return "later";
  return new Date(seconds * 1000).toISOString().replace(".000Z", "Z");
}
