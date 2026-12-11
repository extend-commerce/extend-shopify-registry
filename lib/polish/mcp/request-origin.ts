// Next.js can rewrite `request.url` to `localhost`, so the Host header is the address the client used.
// X-Forwarded-* headers are written by whoever sends the request, so they count only behind a trusted proxy.
export function getRequestOrigin(request: Request, options: { isBehindTrustedProxy: boolean }): string {
  const url = new URL(request.url);
  const forwardedProtocol = options.isBehindTrustedProxy ? request.headers.get("x-forwarded-proto") : null;
  const forwardedHost = options.isBehindTrustedProxy ? request.headers.get("x-forwarded-host") : null;
  const protocol = forwardedProtocol ?? url.protocol.replace(":", "");
  const host = forwardedHost ?? request.headers.get("host") ?? url.host;
  return `${protocol}://${host}`;
}
