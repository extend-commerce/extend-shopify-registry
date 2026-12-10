import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { createPolishServer } from "./create-polish-server";
import { getRequestOrigin } from "./request-origin";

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
export async function handleMcpRequest(request: Request): Promise<Response> {
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await createPolishServer({ galleryOrigin: getRequestOrigin(request) }).connect(transport);
  return transport.handleRequest(request);
}
