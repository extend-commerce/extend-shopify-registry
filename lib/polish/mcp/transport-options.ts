export const MAXIMUM_REQUEST_BODY_BYTES = 1024 * 1024;

export type McpEnvironment = Partial<Record<string, string>>;

export type AllowList = {
  allowedHosts: string[];
  allowedOrigins: string[];
};

const LOCAL_HOST_NAMES = ["localhost", "127.0.0.1", "[::1]"];
const VERCEL_HOST_VARIABLES = ["VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"];

function splitList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

function buildOrigins(hosts: string[]): string[] {
  return hosts.flatMap((host) => [`http://${host}`, `https://${host}`]);
}

function listUnique(values: string[]): string[] {
  return [...new Set(values)];
}

// Vercel gives every deployment these names without a scheme and serves them over https only.
function readVercelHosts(environment: McpEnvironment): string[] {
  return listUnique(VERCEL_HOST_VARIABLES.flatMap((name) => splitList(environment[name])));
}

/**
 * The Host and Origin values the endpoint accepts. A browser page on another site
 * can point its own domain at 127.0.0.1 and call this endpoint (DNS rebinding), so
 * by default only the local names on the server's own port get in. On a Vercel
 * deployment its own host names get in too, so it needs no configuration.
 */
export function buildAllowList(request: Request, environment: McpEnvironment): AllowList {
  const { port } = new URL(request.url);
  const localHosts = LOCAL_HOST_NAMES.map((name) => (port === "" ? name : `${name}:${port}`));
  const configuredHosts = splitList(environment.POLISH_MCP_ALLOWED_HOSTS);
  const baseHosts = configuredHosts.length > 0 ? configuredHosts : localHosts;
  const configuredOrigins = splitList(environment.POLISH_MCP_ALLOWED_ORIGINS);
  const baseOrigins = configuredOrigins.length > 0 ? configuredOrigins : buildOrigins(baseHosts);
  const vercelHosts = readVercelHosts(environment);
  return {
    allowedHosts: listUnique([...baseHosts, ...vercelHosts]),
    allowedOrigins: listUnique([...baseOrigins, ...vercelHosts.map((host) => `https://${host}`)]),
  };
}

export function isTrustedProxyConfigured(environment: McpEnvironment): boolean {
  return environment.POLISH_MCP_TRUSTED_PROXY === "true";
}
