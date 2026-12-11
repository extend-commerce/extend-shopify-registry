import { describe, expect, it } from "vitest";

import { getRequestOrigin } from "./request-origin";

const BEHIND_PROXY = { isBehindTrustedProxy: true };
const DIRECT = { isBehindTrustedProxy: false };

describe("getRequestOrigin", () => {
  it("uses the Host header over a rewritten request URL", () => {
    const request = new Request("http://localhost:3000/mcp", { headers: { host: "127.0.0.1:3000" } });

    expect(getRequestOrigin(request, DIRECT)).toBe("http://127.0.0.1:3000");
  });

  it("uses the forwarded host and protocol behind a trusted proxy", () => {
    const request = new Request("http://localhost:3000/mcp", {
      headers: { host: "localhost:3000", "x-forwarded-host": "polish.example.com", "x-forwarded-proto": "https" },
    });

    expect(getRequestOrigin(request, BEHIND_PROXY)).toBe("https://polish.example.com");
  });

  it("ignores forwarded headers when no proxy is trusted", () => {
    const request = new Request("http://localhost:3000/mcp", {
      headers: { host: "localhost:3000", "x-forwarded-host": "evil.example.com", "x-forwarded-proto": "https" },
    });

    expect(getRequestOrigin(request, DIRECT)).toBe("http://localhost:3000");
  });

  it("falls back to the request URL when there are no headers to go on", () => {
    expect(getRequestOrigin(new Request("http://localhost:3000/mcp"), DIRECT)).toBe("http://localhost:3000");
  });
});
