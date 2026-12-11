import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { z } from "zod";

import { ADMIN_ANSWER_CASES } from "./admin-answer-cases";

const FIXTURE_DIRECTORY = fileURLToPath(new URL("../fixtures/admin-answers/", import.meta.url));
const ORIGIN_PLACEHOLDER = "<origin>";

// What an answer to a call with no surface adds after the admin body. The fixtures hold the body only.
const OTHER_SURFACES_SECTION = '\n## Other surfaces\n\nPOS: call start_here with surface "pos".\n';
const OMITTED_SURFACE_FOOTER = '\nNo surface given, so this is the admin answer. For POS, pass surface "pos".\n';

const toolResultSchema = z.object({
  content: z.array(z.object({ type: z.literal("text"), text: z.string() })).min(1),
  isError: z.boolean().optional(),
});

let client: Client;

async function readAnswer(tool: string, args: Record<string, unknown>): Promise<string> {
  const result = toolResultSchema.parse(await client.callTool({ name: tool, arguments: args }));
  expect(result.isError).not.toBe(true);
  return result.content[0].text;
}

function removeOptionalSuffix(text: string, suffix: string): string {
  return text.endsWith(suffix) ? text.slice(0, -suffix.length) : text;
}

function toAdminBody(answer: string, origin: string): string {
  const withoutFooter = removeOptionalSuffix(answer, OMITTED_SURFACE_FOOTER);
  const withoutOtherSurfaces = removeOptionalSuffix(withoutFooter, OTHER_SURFACES_SECTION);
  return withoutOtherSurfaces.replaceAll(origin, ORIGIN_PLACEHOLDER);
}

beforeAll(async () => {
  client = new Client({ name: "polish-admin-pin-client", version: "0.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(inject("mcpUrl"))));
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
