export const MAXIMUM_REQUEST_BODY_BYTES = 1024 * 1024;

export type McpEnvironment = Partial<Record<string, string>>;

export type AllowList = {
  allowedHosts: string[];
  allowedOrigins: string[];
};

const LOCAL_HOST_NAMES = ["localhost", "127.0.0.1", "[::1]"];

function splitList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

function buildOrigins(hosts: string[]): string[] {
  return hosts.flatMap((host) => [`http://${host}`, `https://${host}`]);
}

/**
 * The Host and Origin values the endpoint accepts. A browser page on another site
 * can point its own domain at 127.0.0.1 and call this endpoint (DNS rebinding), so
 * by default only the local names on the server's own port get in.
 */
export function buildAllowList(request: Request, environment: McpEnvironment): AllowList {
  const { port } = new URL(request.url);
  const localHosts = LOCAL_HOST_NAMES.map((name) => (port === "" ? name : `${name}:${port}`));
  const allowedHosts = splitList(environment.POLISH_MCP_ALLOWED_HOSTS);
  const hosts = allowedHosts.length > 0 ? allowedHosts : localHosts;
  const allowedOrigins = splitList(environment.POLISH_MCP_ALLOWED_ORIGINS);
  return { allowedHosts: hosts, allowedOrigins: allowedOrigins.length > 0 ? allowedOrigins : buildOrigins(hosts) };
}

export function isTrustedProxyConfigured(environment: McpEnvironment): boolean {
  return environment.POLISH_MCP_TRUSTED_PROXY === "true";
}
