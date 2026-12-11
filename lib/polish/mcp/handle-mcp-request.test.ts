import { describe, expect, it } from "vitest";

import { handleMcpRequest } from "./handle-mcp-request";
import { MAXIMUM_REQUEST_BODY_BYTES } from "./transport-options";

const LISTEN_URL = "http://localhost:3457/mcp";
const LIST_TOOLS_BODY = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });

function buildPost(headers: Record<string, string>, body: string = LIST_TOOLS_BODY, url: string = LISTEN_URL): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      host: "localhost:3457",
      ...headers,
    },
    body,
  });
}

describe("handleMcpRequest origin checks", () => {
  it("answers a request from localhost on the server's own port", async () => {
    const response = await handleMcpRequest(buildPost({ origin: "http://localhost:3457" }), {});

    expect(response.status).toBe(200);
  });

  it("answers a request that has no Origin header, like an agent does", async () => {
    const response = await handleMcpRequest(buildPost({}), {});

    expect(response.status).toBe(200);
  });

  it("rejects a browser page from a foreign Origin", async () => {
    const response = await handleMcpRequest(buildPost({ origin: "https://evil.example.com" }), {});

    expect(response.status).toBe(403);
  });

  it("rejects a foreign Host header, which is how DNS rebinding arrives", async () => {
    const response = await handleMcpRequest(buildPost({ host: "rebind.example.com" }), {});

    expect(response.status).toBe(403);
  });

  it("accepts a host named in POLISH_MCP_ALLOWED_HOSTS", async () => {
    const environment = { POLISH_MCP_ALLOWED_HOSTS: "polish.example.com" };

    const response = await handleMcpRequest(
      buildPost({ host: "polish.example.com", origin: "https://polish.example.com" }),
      environment,
    );

    expect(response.status).toBe(200);
  });

  it("accepts the deployment's own Vercel host with no configuration", async () => {
    const environment = { VERCEL_URL: "polish-abc123.vercel.app" };

    const response = await handleMcpRequest(
      buildPost({ host: "polish-abc123.vercel.app", origin: "https://polish-abc123.vercel.app" }),
      environment,
    );

    expect(response.status).toBe(200);
  });

  it("still rejects a foreign host on a Vercel deployment", async () => {
    const environment = { VERCEL_URL: "polish-abc123.vercel.app" };

    const response = await handleMcpRequest(buildPost({ host: "rebind.example.com" }), environment);

    expect(response.status).toBe(403);
  });

  it("still rejects a foreign Origin on a Vercel deployment", async () => {
    const environment = { VERCEL_URL: "polish-abc123.vercel.app" };

    const response = await handleMcpRequest(
      buildPost({ host: "polish-abc123.vercel.app", origin: "https://evil.example.com" }),
      environment,
    );

    expect(response.status).toBe(403);
  });
});

describe("handleMcpRequest body limit", () => {
  it("rejects a declared body over 1 MB with a JSON-RPC error", async () => {
    const oversized = "x".repeat(MAXIMUM_REQUEST_BODY_BYTES + 1);

    const response = await handleMcpRequest(
      buildPost({ "content-length": String(oversized.length) }, oversized),
      {},
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ jsonrpc: "2.0", error: { code: -32000 } });
  });

  it("rejects a body over 1 MB that did not declare its length", async () => {
    const oversized = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", pad: "x".repeat(MAXIMUM_REQUEST_BODY_BYTES) });
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(oversized));
        controller.close();
      },
    });
    const request = new Request(LISTEN_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", host: "localhost:3457" },
      body: stream,
      duplex: "half",
    } as RequestInit);

    const response = await handleMcpRequest(request, {});

    expect(response.status).toBe(413);
  });
});
