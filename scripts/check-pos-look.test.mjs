import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { runCheck } from "./check-pos-look.mjs";
import { readScreenshotDirectory } from "./check-pos-look-core.mjs";

const DIRECTORY = "packages/screenshots/";
const PINNED_COMMIT = "a".repeat(40);
const CURRENT_COMMIT = "b".repeat(40);
const TOKEN = "ghp_secret_token_value";

const manifest = {
  repository: "Shopify/ui-extensions",
  branch: "2026-10",
  commit: PINNED_COMMIT,
  screenshots: [
    { path: `${DIRECTORY}badge.png`, sha: "a1" },
    { path: `${DIRECTORY}button.png`, sha: "b1" },
  ],
};

function treeResponse(entries, extra = {}) {
  return Response.json({ tree: entries.map(([name, sha]) => ({ path: name, type: "blob", sha })), truncated: false, ...extra });
}

/** Answers like GitHub for the three calls the check makes. `overrides` replaces one answer by a function of the URL. */
function createGitHub({ currentEntries, pinnedEntries = [["badge.png", "a1"], ["button.png", "b1"]], overrides = {} }) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), headers: init?.headers ?? {} });
    const target = String(url);
    if (overrides.all) return overrides.all(target);
    if (target.includes("/commits/")) return overrides.commit ? overrides.commit() : new Response(CURRENT_COMMIT);
    if (target.includes(`/git/trees/${CURRENT_COMMIT}:`)) return overrides.currentTree ? overrides.currentTree() : treeResponse(currentEntries);
    if (target.includes(`/git/trees/${PINNED_COMMIT}:`)) return overrides.pinnedTree ? overrides.pinnedTree() : treeResponse(pinnedEntries);
    return new Response("unexpected call", { status: 500 });
  };
  return { fetchImpl, calls };
}

const UNCHANGED = [["badge.png", "a1"], ["button.png", "b1"]];

describe("runCheck", () => {
  it("exits 0 and says there are no changes when the manifest screenshots are the same", async () => {
    const { fetchImpl } = createGitHub({ currentEntries: UNCHANGED });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });

    expect(exitCode).toBe(0);
    expect(lines.join("\n")).toContain("No changes. All 2 manifest screenshots");
  });

  it("asks GitHub for the branch's commit first, then the screenshot folder of that commit and of the pinned commit", async () => {
    const { fetchImpl, calls } = createGitHub({ currentEntries: UNCHANGED });

    await runCheck({ manifest, fetchImpl });

    expect(calls.map((call) => call.url)).toEqual([
      "https://api.github.com/repos/Shopify/ui-extensions/commits/2026-10",
      `https://api.github.com/repos/Shopify/ui-extensions/git/trees/${CURRENT_COMMIT}:packages/screenshots`,
      `https://api.github.com/repos/Shopify/ui-extensions/git/trees/${PINNED_COMMIT}:packages/screenshots`,
    ]);
  });

  it("exits 1 and lists what changed, was removed and was added", async () => {
    const { fetchImpl } = createGitHub({ currentEntries: [["badge.png", "a2"], ["fresh.png", "f1"]] });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });
    const text = lines.join("\n");

    expect(exitCode).toBe(1);
    expect(text).toContain(`${DIRECTORY}badge.png (a1 to a2)`);
    expect(text).toContain("Removed screenshots (1)");
    expect(text).toContain(`${DIRECTORY}button.png`);
    expect(text).toContain("Added screenshots (1)");
    expect(text).toContain(`${DIRECTORY}fresh.png`);
    expect(text).not.toContain("No changes");
  });

  it("exits 1 when the manifest disagrees with the pinned commit", async () => {
    const { fetchImpl } = createGitHub({ currentEntries: UNCHANGED, pinnedEntries: [["badge.png", "other"], ["button.png", "b1"]] });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });

    expect(exitCode).toBe(1);
    expect(lines.join("\n")).toContain("Manifest problems (1)");
  });

  it("exits 2 and says nothing was compared when the tree is truncated", async () => {
    const { fetchImpl } = createGitHub({ currentEntries: UNCHANGED, overrides: { currentTree: () => treeResponse(UNCHANGED, { truncated: true }) } });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });

    expect(exitCode).toBe(2);
    expect(lines.join("\n")).toMatch(/truncated.*Nothing was compared/);
    expect(lines.join("\n")).not.toContain("No changes");
  });

  it("exits 2 with the reset time when GitHub's rate limit is used up", async () => {
    const limited = () => Response.json({ message: "API rate limit exceeded" }, { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1797245916" } });
    const { fetchImpl } = createGitHub({ currentEntries: UNCHANGED, overrides: { all: limited } });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });

    expect(exitCode).toBe(2);
    expect(lines.join("\n")).toContain("rate limit is used up. It resets at 2026-12-14T10:58:36Z");
    expect(lines.join("\n")).toContain("GITHUB_TOKEN");
  });

  it("exits 2 and names the status for any other HTTP error", async () => {
    const { fetchImpl } = createGitHub({ currentEntries: UNCHANGED, overrides: { currentTree: () => Response.json({ message: "Server Error" }, { status: 500 }) } });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });

    expect(exitCode).toBe(2);
    expect(lines.join("\n")).toContain("HTTP 500");
    expect(lines.join("\n")).toContain("Server Error");
  });

  it("exits 2 and says the branch or folder was not found on a 404", async () => {
    const { fetchImpl } = createGitHub({ currentEntries: UNCHANGED, overrides: { commit: () => Response.json({ message: "Not Found" }, { status: 404 }) } });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });

    expect(exitCode).toBe(2);
    expect(lines.join("\n")).toContain("HTTP 404");
  });

  it("exits 2 and says to check the connection when there is no network", async () => {
    const fetchImpl = async () => {
      throw new TypeError("fetch failed", { cause: new Error("getaddrinfo ENOTFOUND api.github.com") });
    };

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl });

    expect(exitCode).toBe(2);
    expect(lines.join("\n")).toContain("Could not reach api.github.com");
    expect(lines.join("\n")).not.toContain("No changes");
  });

  it("exits 2 when GitHub does not answer in time", async () => {
    const fetchImpl = async (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(init.signal.reason));
      });

    const { exitCode, lines } = await runCheck({ manifest, fetchImpl, timeoutMs: 20 });

    expect(exitCode).toBe(2);
    expect(lines.join("\n")).toContain("did not answer within 0.02 seconds");
  });

  it("exits 2 when GitHub answers with something that is not a tree or not a commit", async () => {
    const notJson = createGitHub({ currentEntries: UNCHANGED, overrides: { currentTree: () => new Response("<html>") } });
    const badCommit = createGitHub({ currentEntries: UNCHANGED, overrides: { commit: () => new Response("nope") } });
    const noList = createGitHub({ currentEntries: UNCHANGED, overrides: { currentTree: () => Response.json({ truncated: false }) } });

    const results = await Promise.all([notJson, badCommit, noList].map(({ fetchImpl }) => runCheck({ manifest, fetchImpl })));

    expect(results.map((result) => result.exitCode)).toEqual([2, 2, 2]);
  });

  it("sends the token from the environment to GitHub and never prints it", async () => {
    const { fetchImpl, calls } = createGitHub({ currentEntries: UNCHANGED });
    const badCredentials = () => Response.json({ message: "Bad credentials" }, { status: 401 });
    const refused = createGitHub({ currentEntries: UNCHANGED, overrides: { all: badCredentials } });

    const ok = await runCheck({ manifest, fetchImpl, env: { GITHUB_TOKEN: TOKEN } });
    const failed = await runCheck({ manifest, fetchImpl: refused.fetchImpl, env: { GH_TOKEN: TOKEN } });

    expect(calls.every((call) => call.headers.Authorization === `Bearer ${TOKEN}`)).toBe(true);
    expect(ok.lines.join("\n")).not.toContain(TOKEN);
    expect(failed.exitCode).toBe(2);
    expect(failed.lines.join("\n")).toContain("HTTP 401");
    expect(failed.lines.join("\n")).not.toContain(TOKEN);
  });

  it("sends no Authorization header without a token", async () => {
    const { fetchImpl, calls } = createGitHub({ currentEntries: UNCHANGED });

    await runCheck({ manifest, fetchImpl, env: {} });

    expect(calls.some((call) => "Authorization" in call.headers)).toBe(false);
  });

  it("exits 2 for a manifest that spans folders", async () => {
    const { fetchImpl } = createGitHub({ currentEntries: UNCHANGED });
    const broken = { ...manifest, screenshots: [...manifest.screenshots, { path: "elsewhere/x.png", sha: "x" }] };

    const { exitCode, lines } = await runCheck({ manifest: broken, fetchImpl });

    expect(exitCode).toBe(2);
    expect(lines.join("\n")).toContain("exactly one folder");
  });
});

describe("the real screenshot manifest", () => {
  const realManifest = JSON.parse(readFileSync(new URL("../app/gallery/_pos/look/screenshots-manifest.json", import.meta.url), "utf8"));

  it("lists screenshots from one folder, each with a blob SHA, at a full commit SHA", () => {
    expect(readScreenshotDirectory(realManifest.screenshots)).toMatch(/\/$/);
    expect(realManifest.screenshots.every((screenshot) => /^[0-9a-f]{40}$/.test(screenshot.sha))).toBe(true);
    expect(realManifest.commit).toMatch(/^[0-9a-f]{40}$/);
  });
});
