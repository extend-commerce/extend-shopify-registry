import { describe, expect, it } from "vitest";

import { getRequestOrigin } from "./request-origin";

describe("getRequestOrigin", () => {
  it("uses the Host header over a rewritten request URL", () => {
    const request = new Request("http://localhost:3000/mcp", { headers: { host: "127.0.0.1:3000" } });

    expect(getRequestOrigin(request)).toBe("http://127.0.0.1:3000");
  });

  it("uses the forwarded host and protocol behind a proxy", () => {
    const request = new Request("http://localhost:3000/mcp", {
      headers: { host: "localhost:3000", "x-forwarded-host": "polish.example.com", "x-forwarded-proto": "https" },
    });

    expect(getRequestOrigin(request)).toBe("https://polish.example.com");
  });

  it("falls back to the request URL when there are no headers to go on", () => {
    expect(getRequestOrigin(new Request("http://localhost:3000/mcp"))).toBe("http://localhost:3000");
  });
});
