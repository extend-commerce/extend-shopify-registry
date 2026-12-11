import { describe, expect, it } from "vitest";

import { checkBold, checkLinkPunctuation, checkLinkText } from "./markup-checks";
import { createScrubber } from "./scrub-text";

const scrub = createScrubber([]);

function run(check: typeof checkBold, text: string): string[] {
  return check({ text: scrub(text), role: "body", earlierStrings: [], appWordList: undefined }).map(
    (violation) => violation.message,
  );
}

describe("checkBold on tags", () => {
  it("flags a bold tag that is the whole string", () => {
    expect(run(checkBold, "<strong>Price list</strong>")).toEqual(["Bold is used as a heading or a title."]);
  });

  it("matches a closing tag in any letter case", () => {
    expect(run(checkBold, "<B>Price list</B>")).toEqual(["Bold is used as a heading or a title."]);
  });

  it("does not mistake <br> for a bold tag", () => {
    expect(run(checkBold, "Line<br>break</b>")).toEqual([]);
  });

  it("counts every bold span", () => {
    expect(run(checkBold, "A <b>b</b> and <b>c</b> and <b>d</b> here")).toContain("The copy has 3 bold spans.");
  });
});

describe("link checks on tags", () => {
  it("flags link text that says here", () => {
    expect(run(checkLinkText, 'See <a href="/x">here</a> for more')).toHaveLength(1);
  });

  it("ignores a link tag that is never closed", () => {
    expect(run(checkLinkText, '<a href="/x">here')).toEqual([]);
  });

  it("finds a link after an earlier link tag is closed", () => {
    expect(run(checkLinkText, '<a href="/y">Orders</a> and <a href="/x">click here</a>')).toHaveLength(1);
  });

  it("flags punctuation inside a link tag", () => {
    expect(run(checkLinkPunctuation, 'Read <a href="/x">the guide,</a> first')).toHaveLength(1);
  });

  it("flags punctuation inside a markdown link", () => {
    expect(run(checkLinkPunctuation, "Read [the guide,](/x) first")).toHaveLength(1);
  });
});
