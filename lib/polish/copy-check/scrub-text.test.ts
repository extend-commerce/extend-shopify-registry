import { describe, expect, it } from "vitest";

import { createScrubber, findPlaceholderNames, MASK } from "./scrub-text";

const scrub = createScrubber(["Acme Loyalty"]);

describe("scrubText", () => {
  it.each([
    ["Run `npm install` first", "Run " + MASK + " first"],
    ["Visit https://example.com/Getting-Started now", "Visit " + MASK + " now"],
    ["Write to help@example.com today", "Write to " + MASK + " today"],
    ["Hello {name}, you have {{ count }} items and ${total}", "Hello " + MASK + ", you have " + MASK + " items and " + MASK],
    ["Set the productTitle and product_handle fields", "Set the " + MASK + " and " + MASK + " fields"],
    ["Open product.title or cat_shirt.png", "Open " + MASK + " or " + MASK],
    ["Set --es-radius to 4px", "Set " + MASK + " to 4px"],
  ])("hides code-like text in %j", (text, expected) => {
    expect(scrub(text).withoutCode).toBe(expected);
  });

  it("keeps sentence words such as e.g. and plain hyphenated words", () => {
    expect(scrub("Use tags, e.g. gifts, for step-by-step help").withoutCode).toBe("Use tags, e.g. gifts, for step-by-step help");
  });

  it("hides what the merchant typed between quotation marks", () => {
    expect(scrub("Delete “Summer Sale” and \"Spring Sale\"").withoutQuotes).toBe(`Delete ${MASK} and ${MASK}`);
  });

  it("keeps quoted text in the code-free version, so rules about quotation marks can see it", () => {
    expect(scrub("Delete “Summer Sale”").withoutCode).toBe("Delete “Summer Sale”");
  });

  it("hides product and brand names, including the app's own proper nouns", () => {
    expect(scrub("Connect Shopify POS to Acme Loyalty").withoutNames).toBe(`Connect ${MASK} to ${MASK}`);
  });

  it("does not hide a name inside a longer word", () => {
    expect(scrub("Googled it").withoutNames).toBe("Googled it");
  });
});

describe("findPlaceholderNames", () => {
  it("lists the names inside every kind of template placeholder", () => {
    expect(findPlaceholderNames("Hi {name}, {{ order.total }} and ${tax}")).toEqual(["name", "order.total", "tax"]);
  });
});
