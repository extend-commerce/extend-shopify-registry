import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { createPolishServer } from "./create-polish-server";
import { getRequestOrigin } from "./request-origin";
import {
  buildAllowList,
  isTrustedProxyConfigured,
  MAXIMUM_REQUEST_BODY_BYTES,
  type McpEnvironment,
} from "./transport-options";

const METHOD_NOT_ALLOWED_BODY = {
  jsonrpc: "2.0",
  error: { code: -32000, message: "Method not allowed. Send MCP messages with POST." },
  id: null,
};

export function rejectUnsupportedMethod(): Response {
  return Response.json(METHOD_NOT_ALLOWED_BODY, {
    status: 405,
    headers: { Allow: "POST" },
  });
}

// Stateless: a fresh server and transport per request, because a stateless
// transport cannot be reused and the tools keep no per-client state.
// The transport answers a body over the limit with a 413 JSON-RPC error. It checks
// Content-Length first and then counts the bytes it reads, before it parses anything.
export async function handleMcpRequest(
  request: Request,
  environment: McpEnvironment = process.env,
): Promise<Response> {
  const { allowedHosts, allowedOrigins } = buildAllowList(request, environment);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    enableDnsRebindingProtection: true,
    allowedHosts,
    allowedOrigins,
    maxRequestBodySize: MAXIMUM_REQUEST_BODY_BYTES,
  });
  const galleryOrigin = getRequestOrigin(request, { isBehindTrustedProxy: isTrustedProxyConfigured(environment) });
  await createPolishServer({ galleryOrigin }).connect(transport);
  return transport.handleRequest(request);
}
