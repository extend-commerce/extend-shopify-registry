import { describe, expect, it } from "vitest";

import { checkDesign, type DesignLanguage } from "./check-design";

function ruleIdsFor(code: string, language?: DesignLanguage): string[] {
  return checkDesign({ code, language }).map((flag) => flag.ruleId);
}

function expectFlag(code: string, ruleId: string, language?: DesignLanguage): void {
  expect(ruleIdsFor(code, language)).toContain(ruleId);
}

function expectClean(code: string, language?: DesignLanguage): void {
  expect(checkDesign({ code, language })).toEqual([]);
}

describe("DES-04: transition all", () => {
  it.each([
    ["the shorthand", ".card { transition: all 0.2s ease-out; }"],
    ["all after the duration", ".card { transition: 150ms all; }"],
    ["all in a list", ".card { transition: opacity 150ms, all 150ms; }"],
    ["transition-property", ".card { transition-property: all; }"],
  ])("flags %s in CSS", (_name, css) => {
    expectFlag(css, "DES-04", "css");
  });

  it("flags transition-all and transition-[all] in Tailwind classes", () => {
    expectFlag('<div className="p-2 transition-all duration-150" />', "DES-04", "tsx");
    expectFlag('<div className="transition-[all]" />', "DES-04", "tsx");
  });

  it("flags transition all in a style object", () => {
    expectFlag('<div style={{ transition: "all 150ms ease-out" }} />', "DES-04", "tsx");
  });

  it("passes named properties and the plain Tailwind transition utilities", () => {
    expectClean(".card { transition: opacity 150ms ease-out, transform 150ms ease-out; }", "css");
    expectClean('<div className="transition transition-colors transition-opacity" />', "tsx");
  });

  it("does not mistake allow-discrete for all", () => {
    expectClean(".card { transition: opacity 150ms allow-discrete; }", "css");
  });
});

describe("DES-03: ease-in", () => {
  it.each([
    ["the ease-in keyword", ".a { transition: opacity 150ms ease-in; }"],
    ["the animation shorthand", ".a { animation: fade 150ms ease-in; }"],
    ["transition-timing-function", ".a { transition-timing-function: ease-in; }"],
    ["the CSS ease-in curve", ".a { transition: opacity 150ms cubic-bezier(.42,0,1,1); }"],
    ["an accelerate curve", ".a { transition-timing-function: cubic-bezier(0.4, 0, 1, 1); }"],
    ["a quad ease-in curve", ".a { --ease: cubic-bezier(.11, 0, .5, 0); }"],
  ])("flags %s", (_name, css) => {
    expectFlag(css, "DES-03", "css");
  });

  it("flags Tailwind ease-in and an ease-in curve in ease-[...]", () => {
    expectFlag('<div className="transition-opacity ease-in" />', "DES-03", "tsx");
    expectFlag('<div className="hover:ease-in" />', "DES-03", "tsx");
    expectFlag('<div className="ease-[cubic-bezier(0.4,0,1,1)]" />', "DES-03", "tsx");
  });

  it("passes ease-out, ease-in-out, the default curve and other curves that do not start slowly", () => {
    expectClean(".a { transition: opacity 150ms ease-out; }", "css");
    expectClean(".a { transition: opacity 150ms ease-in-out; }", "css");
    expectClean(".a { transition: opacity 150ms cubic-bezier(.19,.91,.38,1); }", "css");
    expectClean(".a { transition: opacity 150ms cubic-bezier(.42,0,.58,1); }", "css");
    expectClean(".a { transition: opacity 150ms cubic-bezier(.4,0,.2,1); }", "css");
    expectClean('<div className="ease-out ease-in-out ease-linear ease-[cubic-bezier(.19,.91,.38,1)]" />', "tsx");
  });
});

describe("DES-05: entering from scale(0)", () => {
  it.each([
    ["scale(0)", ".pop { transform: scale(0); }"],
    ["scale(0, 0)", ".pop { transform: translateY(4px) scale(0, 0); }"],
    ["scale3d(0,0,1)", ".pop { transform: scale3d(0,0,1); }"],
    ["the scale property", ".pop { scale: 0; }"],
    ["a starting style", "@starting-style { .pop { transform: scale(0); } }"],
    ["the first keyframe", "@keyframes grow { from { transform: scale(0); } to { transform: scale(1); } }"],
  ])("flags %s", (_name, css) => {
    expectFlag(css, "DES-05", "css");
  });

  it("flags Tailwind scale-0 and scale-[0]", () => {
    expectFlag('<div className="scale-0 data-[state=open]:scale-100" />', "DES-05", "tsx");
    expectFlag('<div className="scale-[0]" />', "DES-05", "tsx");
  });

  it("passes scale(0.95), scaleX(0) and scale-95", () => {
    expectClean(".pop { transform: scale(0.95); opacity: 0; }", "css");
    expectClean(".bar { transform: scaleX(0); }", "css");
    expectClean('<div className="scale-95 scale-x-0" />', "tsx");
  });

  it("does not flag shrinking to scale(0) on exit", () => {
    expectClean("@keyframes shrink { from { transform: scale(1); } to { transform: scale(0); } }", "css");
    expectClean('.pop[data-state="closed"] { transform: scale(0); }', "css");
    expectClean('<div className="data-[state=closed]:scale-0" />', "tsx");
  });
});

describe("DES-27: backdrop-filter", () => {
  it.each([
    ["backdrop-filter", ".glass { backdrop-filter: blur(8px); }"],
    ["the webkit prefix", ".glass { -webkit-backdrop-filter: blur(8px); }"],
  ])("flags %s in CSS", (_name, css) => {
    expectFlag(css, "DES-27", "css");
  });

  it("flags Tailwind backdrop utilities, including arbitrary properties and style objects", () => {
    expectFlag('<div className="backdrop-blur-sm" />', "DES-27", "tsx");
    expectFlag('<div className="md:backdrop-brightness-50" />', "DES-27", "tsx");
    expectFlag('<div className="[backdrop-filter:blur(4px)]" />', "DES-27", "tsx");
    expectFlag('<div style={{ backdropFilter: "blur(4px)" }} />', "DES-27", "tsx");
    expectFlag('<div style={{ WebkitBackdropFilter: "blur(4px)" }} />', "DES-27", "tsx");
  });

  it("passes backdrop-filter none, the backdrop: variant and the ::backdrop pseudo-element", () => {
    expectClean(".glass { backdrop-filter: none; }", "css");
    expectClean('<dialog className="backdrop:bg-[var(--es-overlay)] backdrop-blur-none" />', "tsx");
    expectClean("dialog::backdrop { background: var(--es-overlay); }", "css");
  });
});

describe("DES-35: raw colours", () => {
  it.each([
    ["a 3-digit hex", ".a { color: #fff; }"],
    ["a 6-digit hex", ".a { background: #1a2b3c; }"],
    ["an 8-digit hex", ".a { border-color: #1a2b3c80; }"],
    ["rgb()", ".a { color: rgb(0 0 0 / 50%); }"],
    ["rgba()", ".a { color: rgba(0, 0, 0, 0.5); }"],
    ["hsl()", ".a { color: hsl(210 40% 50%); }"],
    ["oklch()", ".a { color: oklch(0.7 0.1 200); }"],
    ["a named colour", ".a { border: 1px solid red; }"],
    ["a named colour in a gradient", ".a { background: linear-gradient(white, black); }"],
    ["a colour in a shadow", ".a { box-shadow: 0 0 0 1px #000; }"],
    ["a custom property that holds a colour", ":root { --brand: #ff0000; }"],
  ])("flags %s", (_name, css) => {
    expectFlag(css, "DES-35", "css");
  });

  it("flags Tailwind palette classes, black, white and arbitrary colours", () => {
    for (const className of [
      "bg-red-500",
      "text-slate-900",
      "hover:bg-blue-600/50",
      "border-gray-200",
      "text-white",
      "bg-black",
      "ring-emerald-400",
      "bg-[#ff0000]",
      "text-[rgb(0,0,0)]",
      "shadow-[0_0_0_1px_#000]",
    ]) {
      expect(ruleIdsFor(`<div className="${className}" />`, "tsx"), className).toContain("DES-35");
    }
  });

  it("flags raw colours in style objects and SVG attributes", () => {
    expectFlag('<div style={{ color: "#333", background: "white" }} />', "DES-35", "tsx");
    expectFlag('<path fill="#000" stroke="red" />', "DES-35", "tsx");
  });

  it("passes tokens, currentColor, transparent, system colours and non-colour hashes", () => {
    expectClean(".a { color: var(--es-text); background: var(--es-bg); border: 1px solid var(--es-border); }", "css");
    expectClean(".a { color: currentColor; background: transparent; border-color: CanvasText; }", "css");
    expectClean(':root { --es-text: #303030; }', "css");
    expectClean('<svg><path fill="currentColor" stroke="none" /></svg>', "tsx");
    expectClean('<a href="#fade" id="add">x</a>', "tsx");
    expectClean('<div className="bg-(--es-bg) text-[var(--es-text)] bg-primary text-[14px] text-sm" />', "tsx");
  });

  it("passes a colour fallback inside an --es-* var()", () => {
    expectClean(".a { color: var(--es-text, #303030); background: var(--es-bg, white); }", "css");
  });

  it("flags a fallback inside a var() that is not an --es-* token", () => {
    expectFlag(".a { color: var(--brand, #fff); }", "DES-35", "css");
  });

  it("passes colour functions built from tokens and colours inside url()", () => {
    expectClean(".a { color: rgb(var(--es-text-rgb) / 50%); background: url(data:image/svg+xml;fill=%23fff#fff); }", "css");
  });

  it("does not take a duration or timing keyword for a colour", () => {
    expectClean(".a { transition: opacity 150ms ease-out; font-family: Inter, sans-serif; }", "css");
  });
});

describe("DES-09: hover without the gate", () => {
  it("flags :hover outside a hover media query", () => {
    expectFlag(".btn:hover { background: var(--es-bg-hover); }", "DES-09", "css");
    expectFlag("@media (min-width: 600px) { .btn:hover { opacity: 0.8; } }", "DES-09", "css");
    expectFlag(".btn { &:hover { opacity: 0.8; } }", "DES-09", "css");
  });

  it("points at the :hover selector", () => {
    const [flag] = checkDesign({ code: "a {\n  color: var(--es-text);\n}\n.btn:hover { opacity: 0.8; }", language: "css" });

    expect(flag).toMatchObject({ ruleId: "DES-09", line: 4, column: 5 });
  });

  it("passes :hover behind the gate, or behind hover: hover alone", () => {
    expectClean("@media (hover: hover) and (pointer: fine) { .btn:hover { opacity: 0.8; } }", "css");
    expectClean("@media (hover: hover) { .btn:hover { opacity: 0.8; } }", "css");
    expectClean(".btn { @media (hover: hover) and (pointer: fine) { &:hover { opacity: 0.8; } } }", "css");
  });

  it("does not accept any-hover or hover: none as the gate", () => {
    expectFlag("@media (any-hover: hover) { .btn:hover { opacity: 0.8; } }", "DES-09", "css");
    expectFlag("@media (hover: none) { .btn:hover { opacity: 0.8; } }", "DES-09", "css");
  });

  it("passes Tailwind v4 hover:, group-hover: and peer-hover:, which are already gated", () => {
    expectClean('<div className="hover:bg-(--es-bg-hover) group-hover:opacity-80 peer-hover:opacity-80" />', "tsx");
  });

  it("flags an arbitrary [&:hover] variant, which skips Tailwind's gate", () => {
    expectFlag('<div className="[&:hover]:opacity-80" />', "DES-09", "tsx");
    expectClean('<div className="[@media(hover:hover)]:hover:opacity-80" />', "tsx");
  });

  it("flags a custom hover variant that drops the gate", () => {
    expectFlag("@custom-variant hover (&:hover);", "DES-09", "css");
    expectClean("@custom-variant hover (@media (hover: hover) { &:hover });", "css");
  });

  it("passes :not(:hover), which styles the resting state", () => {
    expectClean(".btn:not(:hover) { opacity: 1; }", "css");
  });

  it("flags :hover in CSS-in-JS template text", () => {
    expectFlag("const Button = styled.button`\n  &:hover { opacity: 0.8; }\n`;", "DES-09", "tsx");
  });
});

describe("DES-28: animation on page load", () => {
  it.each([
    ["the animation shorthand on a plain class", ".hero { animation: fade-in 150ms ease-out; }"],
    ["animation-name", ".hero { animation-name: slide; animation-duration: 150ms; }"],
  ])("flags %s", (_name, css) => {
    expectFlag(css, "DES-28", "css");
  });

  it("flags animate-* utilities with no trigger variant", () => {
    expectFlag('<div className="animate-in fade-in" />', "DES-28", "tsx");
    expectFlag('<div className="animate-fade-in" />', "DES-28", "tsx");
    expectFlag('<div className="animate-[fade_150ms_ease-out]" />', "DES-28", "tsx");
    expectFlag('<div className="md:animate-in" />', "DES-28", "tsx");
  });

  it("flags an animation in a style object", () => {
    expectFlag('<div style={{ animation: "fade-in 150ms ease-out" }} />', "DES-28", "tsx");
  });

  it("flags an animation applied through @apply", () => {
    expectFlag(".hero { @apply animate-in; }", "DES-28", "css");
  });

  it("passes animations tied to a state the merchant caused", () => {
    expectClean('.popover[data-state="open"] { animation: pop 150ms ease-out; }', "css");
    expectClean(".btn:active { animation: press 100ms ease-out; }", "css");
    expectClean(".panel.is-open { animation: slide 200ms ease-out; }", "css");
    expectClean('<div className="data-[state=open]:animate-in group-hover:animate-in aria-expanded:animate-in" />', "tsx");
  });

  it("passes looping spinners and skeleton pulses, which are not entrances", () => {
    expectClean(".spinner { animation: spin 1s linear infinite; }", "css");
    expectClean(".spinner { animation-name: spin; animation-duration: 1s; animation-iteration-count: infinite; }", "css");
    expectClean('<div className="animate-spin animate-pulse animate-ping animate-bounce animate-none" />', "tsx");
    expectClean('<div className="animate-[wiggle_1s_ease-in-out_infinite]" />', "tsx");
  });

  it("passes the keyframes themselves and animation none", () => {
    expectClean("@keyframes fade { from { opacity: 0; } to { opacity: 1; } }", "css");
    expectClean(".hero { animation: none; }", "css");
  });

  it("passes animations that only apply under reduced motion", () => {
    expectClean("@media (prefers-reduced-motion: reduce) { .hero { animation: fade 1ms; } }", "css");
  });
});

describe("DES-17: durations outside 100 to 250 ms", () => {
  it.each([
    ["too long in a transition", ".a { transition: opacity 400ms ease-out; }"],
    ["too long in seconds", ".a { transition: opacity 0.4s ease-out; }"],
    ["too short", ".a { transition: opacity 50ms ease-out; }"],
    ["transition-duration", ".a { transition-duration: 500ms; }"],
    ["a list of transitions", ".a { transition: opacity 150ms ease-out, transform 600ms ease-out; }"],
    ["animation-duration", '.a[data-state="open"] { animation-duration: 0.5s; }'],
    ["the animation shorthand", '.a[data-state="open"] { animation: pop 300ms ease-out; }'],
  ])("flags %s", (_name, css) => {
    expectFlag(css, "DES-17", "css");
  });

  it("flags Tailwind duration utilities", () => {
    expectFlag('<div className="duration-500" />', "DES-17", "tsx");
    expectFlag('<div className="duration-75" />', "DES-17", "tsx");
    expectFlag('<div className="duration-[0.4s]" />', "DES-17", "tsx");
    expectFlag('<div className="data-[state=open]:duration-300" />', "DES-17", "tsx");
    expectFlag('<div className="[transition-duration:400ms]" />', "DES-17", "tsx");
    expectFlag('<div style={{ transitionDuration: "400ms" }} />', "DES-17", "tsx");
  });

  it("passes durations from 100 to 250 ms inclusive", () => {
    expectClean(".a { transition: opacity 100ms ease-out; }", "css");
    expectClean(".a { transition: opacity 0.15s ease-out; }", "css");
    expectClean(".a { transition: opacity 250ms ease-out; }", "css");
    expectClean('<div className="duration-100 duration-150 duration-200 duration-[250ms]" />', "tsx");
  });

  it("passes zero durations, variable durations and loops", () => {
    expectClean(".a { transition: none; transition-duration: 0s; }", "css");
    expectClean(".a { transition: opacity var(--duration) ease-out; }", "css");
    expectClean(".spinner { animation: spin 1s linear infinite; }", "css");
    expectClean('<div className="duration-0 duration-(--es-duration) motion-reduce:duration-[1ms]" />', "tsx");
  });

  it("does not read the delay as a duration", () => {
    expectClean(".a { transition: opacity 150ms ease-out 500ms; }", "css");
  });

  it("passes the reduced-motion reset", () => {
    expectClean("@media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms; animation-duration: 0.01ms; } }", "css");
  });
});

describe("what the check ignores", () => {
  it("ignores violations inside CSS comments", () => {
    expectClean("/* transition: all 1s ease-in; color: #fff; */\n.a { color: var(--es-text); }", "css");
  });

  it("ignores violations inside JS and JSX comments", () => {
    expectClean(
      '// className="transition-all bg-red-500"\n/* style={{ color: "#fff" }} */\nconst a = <div>{/* className="ease-in" */}</div>;',
      "tsx",
    );
  });

  it("ignores violations inside CSS strings", () => {
    expectClean('.a::before { content: "transition: all; color: #fff"; }', "css");
  });

  it("ignores violations in JSX text and in strings that are not styles", () => {
    expectClean('<p>Don\'t use transition-all or #fff here</p>\n<a href="#fff" title="red">Link</a>', "tsx");
  });

  it("still reads the line after a JSX apostrophe", () => {
    expectFlag('<p>Don\'t panic</p>\n<div className="transition-all" />', "DES-04", "tsx");
  });

  it("passes the registry's own Tailwind patterns and tokens", () => {
    expectClean(
      '<div className="transition-[background-color,box-shadow] duration-100 hover:bg-(--es-input-bg-surface-hover) hover:shadow-[inset_0_0_0_var(--es-input-border-width)_var(--es-input-border-hover)] data-starting-style:opacity-0 data-ending-style:opacity-0 transition-opacity" />',
      "tsx",
    );
  });

  it("returns nothing for empty code", () => {
    expectClean("", "css");
    expectClean("", "tsx");
  });
});

describe("CSS inside a TSX file", () => {
  it("flags declarations in a template literal at the right line and column", () => {
    const code = ["const Card = styled.div`", "  color: #fff;", "  transition: all 150ms;", "`;"].join("\n");

    const flags = checkDesign({ code, language: "tsx" });

    expect(flags.map((flag) => [flag.ruleId, flag.line, flag.column])).toEqual([
      ["DES-35", 2, 10],
      ["DES-04", 3, 15],
    ]);
  });

  it("flags classes inside cn() and conditional expressions", () => {
    expectFlag('const c = cn("p-2", isOpen && "bg-red-500");', "DES-35", "tsx");
    expectFlag("const c = `p-2 ${isOpen ? 'transition-all' : ''}`;", "DES-04", "tsx");
  });

  it("flags classes in a multi-line JSX attribute string", () => {
    expectFlag('<div className="p-2\n    ease-in" />', "DES-03", "tsx");
  });
});

describe("result shape", () => {
  it("returns the rule ID, line, column, the found text, a message and a fix hint", () => {
    const flags = checkDesign({ code: ".a {\n  transition: all 150ms;\n}", language: "css" });

    expect(flags).toEqual([
      {
        ruleId: "DES-04",
        line: 2,
        column: 15,
        found: "transition: all 150ms",
        message: expect.stringContaining("transition: all"),
        fixHint: expect.stringContaining("Name the properties"),
      },
    ]);
  });

  it("sorts flags by position and reports each problem once", () => {
    const code = '<div className="duration-500 bg-red-500 transition-all" />';

    const flags = checkDesign({ code, language: "tsx" });

    expect(flags.map((flag) => flag.column)).toEqual([17, 30, 41]);
    expect(flags.map((flag) => flag.ruleId)).toEqual(["DES-17", "DES-35", "DES-04"]);
  });

  it("works out the language when none is given", () => {
    expect(ruleIdsFor(".a { transition: all 150ms; }")).toEqual(["DES-04"]);
    expect(ruleIdsFor('<div className="transition-all" />')).toEqual(["DES-04"]);
  });

  it("counts lines in files with Windows line endings", () => {
    const [flag] = checkDesign({ code: ".a {\r\n  transition: all 150ms;\r\n}", language: "css" });

    expect(flag.line).toBe(2);
  });
});
