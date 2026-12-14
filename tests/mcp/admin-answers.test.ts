import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { OTHER_SURFACES_SECTION } from "../../lib/polish/start-here";
import { OMITTED_SURFACE_FOOTER } from "../../lib/polish/surface";
import { ADMIN_ANSWER_CASES } from "./admin-answer-cases";
import { connectPolishClient, type PolishClient } from "./polish-client";

const FIXTURE_DIRECTORY = fileURLToPath(new URL("../fixtures/admin-answers/", import.meta.url));
const ORIGIN_PLACEHOLDER = "<origin>";

// What an answer to a call with no surface adds after the admin body. The fixtures hold the body only,
// so the strip uses the suffixes the server actually appends.

let client: PolishClient;

async function readAnswer(tool: string, args: Record<string, unknown>): Promise<string> {
  const { isError, text } = await client.callTool(tool, args);
  expect(isError).toBe(false);
  return text;
}

function removeOptionalSuffix(text: string, suffix: string): string {
  return text.endsWith(suffix) ? text.slice(0, -suffix.length) : text;
}

function toAdminBody(answer: string, origin: string): string {
  const withoutFooter = removeOptionalSuffix(answer, `\n${OMITTED_SURFACE_FOOTER}\n`);
  const withoutOtherSurfaces = removeOptionalSuffix(withoutFooter, OTHER_SURFACES_SECTION);
  return withoutOtherSurfaces.replaceAll(origin, ORIGIN_PLACEHOLDER);
}

beforeAll(async () => {
  client = await connectPolishClient(inject("mcpUrl"));
});

afterAll(async () => {
  await client.close();
});

// Admin answers are the one place Polish uses golden files, because byte identity is the requirement.
// To change an admin rule on purpose, run `UPDATE_ADMIN_FIXTURES=1 pnpm test:mcp` and commit the new fixtures
// in the same pull request as the rule edit.
describe("the admin answers stay byte for byte what they were before the surface parameter", () => {
  const origin = new URL(inject("mcpUrl")).origin;

  it.each(ADMIN_ANSWER_CASES)("$tool answers $name as pinned", async ({ name, tool, args }) => {
    const body = toAdminBody(await readAnswer(tool, args), origin);
    const fixturePath = `${FIXTURE_DIRECTORY}${name}.txt`;

    if (process.env.UPDATE_ADMIN_FIXTURES === "1") {
      mkdirSync(FIXTURE_DIRECTORY, { recursive: true });
      writeFileSync(fixturePath, body);
    }

    expect(body).toBe(readFileSync(fixturePath, "utf8"));
  });
});
