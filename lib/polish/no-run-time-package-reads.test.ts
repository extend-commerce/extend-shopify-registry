import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

function listSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(path);
    return /\.(?:ts|tsx|mjs)$/.test(entry.name) && !entry.name.includes(".test.") ? [path] : [];
  });
}

describe("the code that runs on the deployed server", () => {
  it("never reads node_modules, which the deployed server does not ship", () => {
    const readers = listSourceFiles(__dirname).filter((path) => readFileSync(path, "utf8").includes("node_modules"));

    expect(readers).toEqual([]);
  });
});
