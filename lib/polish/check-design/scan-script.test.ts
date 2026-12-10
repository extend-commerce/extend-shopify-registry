import { describe, expect, it } from "vitest";

import { scanScript } from "./scan-script";

function textsOf(source: string): string[] {
  return scanScript(source).literals.map((literal) => literal.text);
}

describe("scanScript", () => {
  it("finds single, double and template strings with their offsets", () => {
    const source = `const a = 'one'; const b = "two"; const c = \`three\`;`;

    const { literals } = scanScript(source);

    expect(literals.map((literal) => literal.text)).toEqual(["one", "two", "three"]);
    for (const literal of literals) expect(source.slice(literal.start, literal.end)).toBe(literal.text);
  });

  it("skips strings inside line and block comments", () => {
    expect(textsOf('// "a"\n/* "b" */\nconst c = "c"; {/* "d" */}')).toEqual(["c"]);
  });

  it("keeps a // inside a string", () => {
    expect(textsOf('const url = "https://example.com"; const d = "d";')).toEqual(["https://example.com", "d"]);
  });

  it("reads strings inside template expressions and blanks the expression in the template text", () => {
    const source = "`a ${cond ? \"b\" : 'c'} d`";

    const { literals } = scanScript(source);

    expect(literals.map((literal) => literal.text.trim())).toEqual(["b", "c", `a${" ".repeat(21)}d`]);
    expect(literals[2].text).toHaveLength(source.length - 2);
  });

  it("handles a template inside a template expression", () => {
    expect(textsOf("`x ${`y ${z}`} w`").filter((text) => text.includes("y"))).toHaveLength(1);
  });

  it("does not start a string at an apostrophe that follows a letter", () => {
    expect(textsOf('<p>Don\'t panic</p>\n<div className="a" />')).toEqual(["a"]);
  });

  it("ends an unterminated single-line string at the line break", () => {
    expect(textsOf("const a = 'open\nconst b = \"b\";")).toEqual(["open", "b"]);
  });

  it("lets a JSX attribute string span lines", () => {
    expect(textsOf('<div className="a\n  b" />')).toEqual(["a\n  b"]);
  });

  it("honours escaped quotes", () => {
    expect(textsOf('const a = "say \\"hi\\""; const b = "b";')).toEqual(['say \\"hi\\"', "b"]);
  });
});

describe("scanScript on large input", () => {
  it("scans 30,000 template literals in well under a second", () => {
    const source = "const a = `x ${y} z`;\n".repeat(30_000);

    const startedAt = performance.now();
    const { literals } = scanScript(source);
    const elapsedMilliseconds = performance.now() - startedAt;

    expect(literals).toHaveLength(30_000);
    expect(elapsedMilliseconds).toBeLessThan(500);
  });
});
