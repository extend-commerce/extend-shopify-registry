// Next.js can rewrite `request.url` to `localhost`, so the Host header is the address the client used.
export function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedProtocol = request.headers.get("x-forwarded-proto");
  const protocol = forwardedProtocol ?? url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  return `${protocol}://${host}`;
}
