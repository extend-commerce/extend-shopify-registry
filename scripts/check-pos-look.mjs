/**
 * Checks the POS look against Shopify's repo. It reads the screenshot manifest, asks the GitHub API for the screenshots folder
 * of the manifest's branch as it is now, and prints which manifest screenshots changed or were removed and which screenshots
 * were added since the pinned commit. It needs the network, so it runs from docs/pos-release-checklist.md and not from `pnpm test`.
 *
 * Usage: node scripts/check-pos-look.mjs
 *
 * Set GITHUB_TOKEN (or GH_TOKEN) to raise GitHub's limit of 60 unauthenticated calls an hour. The token is only sent to
 * api.github.com and is never printed. One run makes 3 calls.
 *
 * Exit code 0: checked, nothing changed. 1: checked, and something changed or the manifest is wrong.
 * 2: could not check (no network, timeout, rate limit, an HTTP error, a truncated tree). Never read 2 as "no changes".
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import {
  CheckUnavailableError,
  compareScreenshots,
  describeRateLimitReset,
  findManifestMismatches,
  formatReport,
  isRateLimitResponse,
  readScreenshotDirectory,
  toScreenshotEntries,
} from "./check-pos-look-core.mjs";

const API_ORIGIN = "https://api.github.com";
const REQUEST_TIMEOUT_MS = 15_000;
const COMMIT_SHA = /^[0-9a-f]{40}$/;
const EXIT_UNCHANGED = 0;
const EXIT_CHANGED = 1;
const EXIT_UNAVAILABLE = 2;
const MANIFEST_URL = new URL("../app/gallery/_pos/look/screenshots-manifest.json", import.meta.url);

function readMessage(body) {
  try {
    const parsed = JSON.parse(body);
    return typeof parsed?.message === "string" ? parsed.message : body.slice(0, 200);
  } catch {
    return body.slice(0, 200);
  }
}

function describeFailure({ status, headers, body, hasToken, subject }) {
  const message = readMessage(body);
  const rateLimit = {
    status,
    rateLimitRemaining: headers.get("x-ratelimit-remaining"),
    retryAfter: headers.get("retry-after"),
    message,
  };
  if (isRateLimitResponse(rateLimit)) {
    const hint = hasToken ? "Wait until then." : "Wait until then, or set GITHUB_TOKEN to a GitHub token and run again.";
    return `GitHub's rate limit is used up. It resets at ${describeRateLimitReset(headers.get("x-ratelimit-reset"))}. ${hint} Nothing was compared.`;
  }
  if (status === 401) return "GitHub refused the token in GITHUB_TOKEN or GH_TOKEN (HTTP 401). Unset it or use a valid one. Nothing was compared.";
  if (status === 404) return `GitHub could not find ${subject} (HTTP 404). Check the repository, branch and folder in the manifest. Nothing was compared.`;
  return `GitHub answered HTTP ${status} for ${subject}: ${message}. Nothing was compared.`;
}

async function requestGitHub({ fetchImpl, token, path, accept, subject, timeoutMs }) {
  const headers = { Accept: accept, "User-Agent": "polish-check-pos-look", "X-GitHub-Api-Version": "2022-11-28" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  let body;
  try {
    response = await fetchImpl(`${API_ORIGIN}${path}`, { headers, signal: AbortSignal.timeout(timeoutMs) });
    body = await response.text();
  } catch (cause) {
    if (cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError")) {
      throw new CheckUnavailableError(`GitHub did not answer within ${timeoutMs / 1000} seconds. Nothing was compared.`, { cause });
    }
    throw new CheckUnavailableError("Could not reach api.github.com. Check your connection and run the check again. Nothing was compared.", { cause });
  }
  if (!response.ok) {
    throw new CheckUnavailableError(describeFailure({ status: response.status, headers: response.headers, body, hasToken: Boolean(token), subject }));
  }
  return body;
}

async function fetchBranchCommit(context, { repository, branch }) {
  const body = await requestGitHub({
    ...context,
    path: `/repos/${repository}/commits/${branch}`,
    accept: "application/vnd.github.sha",
    subject: `branch ${branch} of ${repository}`,
  });
  const commit = body.trim();
  if (!COMMIT_SHA.test(commit)) throw new CheckUnavailableError("GitHub's answer for the branch was not a commit SHA. Nothing was compared.");
  return commit;
}

async function fetchScreenshotEntries(context, { repository, commit, directory }) {
  const body = await requestGitHub({
    ...context,
    path: `/repos/${repository}/git/trees/${commit}:${directory.replace(/\/$/, "")}`,
    accept: "application/vnd.github+json",
    subject: `the screenshots folder at ${commit.slice(0, 12)}`,
  });
  let tree;
  try {
    tree = JSON.parse(body);
  } catch (cause) {
    throw new CheckUnavailableError("GitHub's answer for the screenshots folder was not JSON. Nothing was compared.", { cause });
  }
  if (tree?.truncated === true) {
    throw new CheckUnavailableError("GitHub cut the screenshots folder short (it truncated the tree), so some screenshots were not seen. Nothing was compared.");
  }
  if (!Array.isArray(tree?.tree)) throw new CheckUnavailableError("GitHub's answer for the screenshots folder had no list of files. Nothing was compared.");
  return toScreenshotEntries(directory, tree.tree);
}

/**
 * Runs the check and returns what to print, so the whole path tests with a stub for `fetch`.
 *
 * @param {{ manifest: { repository: string, branch: string, commit: string, screenshots: { path: string, sha: string }[] }, fetchImpl?: typeof fetch, env?: Record<string, string | undefined>, timeoutMs?: number }} input
 * @returns {Promise<{ exitCode: number, lines: string[] }>}
 */
export async function runCheck({ manifest, fetchImpl = fetch, env = {}, timeoutMs = REQUEST_TIMEOUT_MS }) {
  const token = env.GITHUB_TOKEN || env.GH_TOKEN || "";
  const context = { fetchImpl, token, timeoutMs };
  const { repository, branch, commit: pinnedCommit, screenshots: manifestScreenshots } = manifest;
  try {
    const directory = readScreenshotDirectory(manifestScreenshots);
    const currentCommit = await fetchBranchCommit(context, { repository, branch });
    const [currentEntries, pinnedEntries] = await Promise.all([
      fetchScreenshotEntries(context, { repository, commit: currentCommit, directory }),
      fetchScreenshotEntries(context, { repository, commit: pinnedCommit, directory }),
    ]);
    const comparison = compareScreenshots({ manifestScreenshots, pinnedEntries, currentEntries });
    const mismatches = findManifestMismatches({ manifestScreenshots, pinnedEntries });
    const { lines, hasFindings } = formatReport({ repository, branch, pinnedCommit, currentCommit, manifestCount: manifestScreenshots.length, comparison, mismatches });
    return { exitCode: hasFindings ? EXIT_CHANGED : EXIT_UNCHANGED, lines };
  } catch (error) {
    if (error instanceof CheckUnavailableError) return { exitCode: EXIT_UNAVAILABLE, lines: [`Could not check: ${error.message}`] };
    return { exitCode: EXIT_UNAVAILABLE, lines: [`Could not check: ${error instanceof Error ? error.message : String(error)} Nothing was compared.`] };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const manifest = JSON.parse(readFileSync(MANIFEST_URL, "utf8"));
  const { exitCode, lines } = await runCheck({ manifest, env: process.env });
  const print = exitCode === EXIT_UNAVAILABLE ? console.error : console.log;
  for (const line of lines) print(line);
  process.exitCode = exitCode;
}
