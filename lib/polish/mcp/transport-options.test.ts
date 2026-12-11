import { describe, expect, it } from "vitest";

import { buildAllowList } from "./transport-options";

const REQUEST = new Request("http://localhost:3000/mcp");
const LOCAL_HOSTS = ["localhost:3000", "127.0.0.1:3000", "[::1]:3000"];
const VERCEL_ENVIRONMENT = {
  VERCEL_URL: "polish-abc123.vercel.app",
  VERCEL_BRANCH_URL: "polish-git-main-team.vercel.app",
  VERCEL_PROJECT_PRODUCTION_URL: "polish.example.com",
};

describe("buildAllowList", () => {
  it("allows only the local names on the server's own port when nothing is set", () => {
    const { allowedHosts, allowedOrigins } = buildAllowList(REQUEST, {});

    expect(allowedHosts).toEqual(LOCAL_HOSTS);
    expect(allowedOrigins).toEqual(LOCAL_HOSTS.flatMap((host) => [`http://${host}`, `https://${host}`]));
  });

  it("adds the deployment's own Vercel hosts and their https origins", () => {
    const { allowedHosts, allowedOrigins } = buildAllowList(REQUEST, VERCEL_ENVIRONMENT);

    expect(allowedHosts).toEqual(expect.arrayContaining(Object.values(VERCEL_ENVIRONMENT)));
    expect(allowedOrigins).toEqual(
      expect.arrayContaining(Object.values(VERCEL_ENVIRONMENT).map((host) => `https://${host}`)),
    );
  });

  it("keeps the local names beside the Vercel hosts", () => {
    const { allowedHosts } = buildAllowList(REQUEST, VERCEL_ENVIRONMENT);

    expect(allowedHosts).toEqual(expect.arrayContaining(LOCAL_HOSTS));
  });

  it("allows a Vercel host over https only", () => {
    const { allowedOrigins } = buildAllowList(REQUEST, { VERCEL_URL: "polish-abc123.vercel.app" });

    expect(allowedOrigins).toContain("https://polish-abc123.vercel.app");
    expect(allowedOrigins).not.toContain("http://polish-abc123.vercel.app");
  });

  it("uses only the Vercel variables that are set", () => {
    const { allowedHosts } = buildAllowList(REQUEST, { VERCEL_URL: "polish-abc123.vercel.app", VERCEL_BRANCH_URL: "" });

    expect(allowedHosts).toEqual([...LOCAL_HOSTS, "polish-abc123.vercel.app"]);
  });

  it("lists a host once when two Vercel variables name the same one", () => {
    const { allowedHosts } = buildAllowList(REQUEST, {
      VERCEL_URL: "polish.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "polish.vercel.app",
    });

    expect(allowedHosts.filter((host) => host === "polish.vercel.app")).toHaveLength(1);
  });

  it("adds the Vercel hosts to the hosts named in POLISH_MCP_ALLOWED_HOSTS, which still replace the local ones", () => {
    const { allowedHosts } = buildAllowList(REQUEST, {
      ...VERCEL_ENVIRONMENT,
      POLISH_MCP_ALLOWED_HOSTS: "internal.example.com",
    });

    expect(allowedHosts).toEqual(["internal.example.com", ...Object.values(VERCEL_ENVIRONMENT)]);
  });

  it("adds the Vercel origins to the origins named in POLISH_MCP_ALLOWED_ORIGINS", () => {
    const { allowedOrigins } = buildAllowList(REQUEST, {
      VERCEL_URL: "polish-abc123.vercel.app",
      POLISH_MCP_ALLOWED_ORIGINS: "https://app.example.com",
    });

    expect(allowedOrigins).toEqual(["https://app.example.com", "https://polish-abc123.vercel.app"]);
  });

  it("does not allow a host the deployment doesn't own", () => {
    const { allowedHosts, allowedOrigins } = buildAllowList(REQUEST, VERCEL_ENVIRONMENT);

    expect(allowedHosts).not.toContain("evil.example.com");
    expect(allowedOrigins).not.toContain("https://evil.example.com");
  });
});
