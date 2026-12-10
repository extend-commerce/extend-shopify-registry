import {
  handleMcpRequest,
  rejectUnsupportedMethod,
} from "@/lib/polish/mcp/handle-mcp-request";

export const dynamic = "force-dynamic";

export function POST(request: Request): Promise<Response> {
  return handleMcpRequest(request);
}

export function GET(): Response {
  return rejectUnsupportedMethod();
}

export function DELETE(): Response {
  return rejectUnsupportedMethod();
}
