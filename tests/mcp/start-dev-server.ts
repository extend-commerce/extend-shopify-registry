import { spawn } from "node:child_process";
import { createServer } from "node:net";

import { type TestProject } from "vitest/node";

const READY_TIMEOUT_MS = 90_000;
const POLL_INTERVAL_MS = 500;

function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      probe.close(() => {
        if (address && typeof address === "object") resolve(address.port);
        else reject(new Error("Could not read the free port"));
      });
    });
  });
}

async function isEndpointUp(url: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    return response.status === 405;
  } catch {
    return false;
  }
}

async function waitUntilUp(url: string): Promise<void> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await isEndpointUp(url)) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error(`The dev server did not answer at ${url} within ${READY_TIMEOUT_MS} ms`);
}

// Starts the real dev server so the test talks to the app the way an agent does.
// Set POLISH_MCP_URL to test an already running server instead.
export default async function startDevServer(project: TestProject): Promise<() => void> {
  const existingUrl = process.env.POLISH_MCP_URL;
  if (existingUrl) {
    project.provide("mcpUrl", existingUrl);
    return () => {};
  }

  const port = await findFreePort();
  const url = `http://127.0.0.1:${port}/mcp`;
  const devServer = spawn("pnpm", ["exec", "next", "dev", "--turbopack", "--port", String(port)], {
    stdio: "ignore",
    detached: true,
  });
  const stopDevServer = (): void => {
    if (devServer.pid !== undefined) process.kill(-devServer.pid, "SIGTERM");
  };

  try {
    await waitUntilUp(url);
  } catch (error) {
    stopDevServer();
    throw error;
  }
  project.provide("mcpUrl", url);
  return stopDevServer;
}
