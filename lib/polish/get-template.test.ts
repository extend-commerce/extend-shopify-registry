import { describe, expect, it } from "vitest";

import cartLineLocale from "@/registry/extend-shopify/pos/pos-cart-line-action/locales/en.default.json";
import orderItemsLocale from "@/registry/extend-shopify/pos/pos-order-items-action/locales/en.default.json";

import { getListTemplatesText, getTemplateText } from "./get-template";
import { POS_CART_LINE_ACTION_TEMPLATE } from "./templates/pos-cart-line-action-template";
import { POS_ORDER_ITEMS_ACTION_TEMPLATE } from "./templates/pos-order-items-action-template";

const ORIGIN = "http://polish.test";

describe("getListTemplatesText", () => {
  it("lists the list page with when to use it and its gallery link", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text).toContain("## list-page");
    expect(text).toContain("- When to use: A page that lists one kind of resource");
    expect(text).toContain("- Gallery: http://polish.test/gallery/list-page");
  });

  it("lists the detail page and the settings page", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text).toContain("- Gallery: http://polish.test/gallery/detail-page");
    expect(text).toContain("- Gallery: http://polish.test/gallery/settings-page");
  });
});

describe("getListTemplatesText for a surface", () => {
  it("lists the admin templates for admin and for no surface alike", () => {
    expect(getListTemplatesText(ORIGIN, "admin")).toBe(getListTemplatesText(ORIGIN));
  });

  it("lists the POS template for POS, with its targets, and no admin template", () => {
    const text = getListTemplatesText(ORIGIN, "pos");

    expect(text).toContain("## pos-smart-grid-tile");
    expect(text).toContain("- Surface: pos");
    expect(text).toContain("- Targets: pos.home.tile.render, pos.home.modal.render");
    expect(text).not.toContain("## list-page");
  });

  it("does not list the POS template for admin", () => {
    expect(getListTemplatesText(ORIGIN)).not.toContain("pos-smart-grid-tile");
  });
});

describe("getTemplateText", () => {
  const text = getTemplateText("list-page", ORIGIN);

  it("returns the code of every file the registry item installs", () => {
    expect(text).toContain("#### `components/list-page/list-page.tsx`");
    expect(text).toContain("export function ListPage<Row extends TableRow>(");
    expect(text).toContain("#### `components/list-page/list-page-query.ts`");
  });

  it("shows the imports as the app gets them after shadcn add", () => {
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).not.toContain("@/registry/extend-shopify");
  });

  it("names the registry components it needs and how to install them", () => {
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toContain("npx shadcn@latest add @extend-shopify/list-page");
  });

  it("gives notes, sample copy, rule IDs and the kept exceptions", () => {
    expect(text).toContain("## Notes");
    expect(text).toContain("button: Create price list");
    expect(text).toMatch(/## Rules it follows\n\n.*TAB-08/);
    expect(text).toContain("WRD-19:");
  });

  it("includes the optional saved views part with its own install command", () => {
    expect(text).toContain("## Optional part: Saved views");
    expect(text).toContain("npx shadcn@latest add @extend-shopify/list-page-saved-views");
    expect(text).toContain("export function SavedViews(");
  });

  it("throws for a template that does not exist, naming the ones that do", () => {
    expect(() => getTemplateText("checkout", ORIGIN)).toThrow(/Unknown template "checkout".*list-page/);
  });
});

describe("getTemplateText for the POS smart grid tile", () => {
  const text = getTemplateText("pos-smart-grid-tile", ORIGIN);

  it("says it is a POS template and gives the prompt that passes surface pos", () => {
    expect(text).toContain("Surface: pos");
    expect(text).toContain('then call start_here with surface "pos" and follow it.');
  });

  it("gives the API version, the minimum POS version and a table of each target with its file", () => {
    expect(text).toContain("- API version: 2026-10");
    expect(text).toContain("- Minimum POS version: 10.19");
    expect(text).toContain("| `pos.home.tile.render` | `~/extensions/pos-smart-grid-tile/src/Tile.tsx` |");
    expect(text).toContain("| `pos.home.modal.render` | `~/extensions/pos-smart-grid-tile/src/Modal.tsx` |");
  });

  it("gives the config snippet and says the CLI writes the rest of the file", () => {
    expect(text).toContain("Not installed: the Shopify CLI writes shopify.extension.toml");
    expect(text).toContain('target = "pos.home.modal.render"');
  });

  it("says POS has no registry components and installs from the built item's URL", () => {
    expect(text).toContain("None. POS extensions cannot use registry components, Tailwind or CSS.");
    expect(text).toContain("Install: `npx shadcn@latest add http://polish.test/r/pos-smart-grid-tile.json`");
  });

  it("gives both code files and the locale file as JSON, each under its target path", () => {
    expect(text).toContain("#### `~/extensions/pos-smart-grid-tile/src/Tile.tsx`");
    expect(text).toContain("#### `~/extensions/pos-smart-grid-tile/src/Modal.tsx`");
    expect(text).toContain("#### `~/extensions/pos-smart-grid-tile/locales/en.default.json`");
    expect(text).toContain("```json");
  });

  it("ends with the validate call for each file with its exact target, then the checks with surface pos", () => {
    const nextSteps = text.slice(text.indexOf("## Next steps"));

    expect(nextSteps).toContain('`extensionTarget: "pos.home.tile.render"`');
    expect(nextSteps).toContain('`extensionTarget: "pos.home.modal.render"`');
    expect(nextSteps).toContain('`check_design` with `surface: "pos"` and `target: "pos.home.tile.render"`');
    expect(nextSteps).toContain('Call `check_copy` with `surface: "pos"`');
  });
});

describe("getTemplateText for the POS detail block", () => {
  const text = getTemplateText("pos-detail-block", ORIGIN);

  it("lists it for POS with its one target, and not for admin", () => {
    expect(getListTemplatesText(ORIGIN, "pos")).toContain("- Targets: pos.customer-details.block.render");
    expect(getListTemplatesText(ORIGIN)).not.toContain("pos-detail-block");
  });

  it("gives the target and file, the locale file and the config snippet", () => {
    expect(text).toContain("| `pos.customer-details.block.render` | `~/extensions/pos-detail-block/src/Block.tsx` |");
    expect(text).toContain("#### `~/extensions/pos-detail-block/locales/en.default.json`");
    expect(text).toContain('target = "pos.customer-details.block.render"');
  });

  it("carries one line in the notes for each of the other block screens", () => {
    expect(text).toContain("pos.product-details.block.render: read shopify.product");
    expect(text).toContain("pos.register-details.block.render: read shopify.cashDrawer");
  });

  it("ends with validate for the block's exact target and both checks for POS", () => {
    const nextSteps = text.slice(text.indexOf("## Next steps"));

    expect(nextSteps).toContain('`extensionTarget: "pos.customer-details.block.render"`');
    expect(nextSteps).toContain('`check_design` with `surface: "pos"` and `target: "pos.customer-details.block.render"`');
  });
});

describe("getTemplateText for the POS form modal", () => {
  const text = getTemplateText("pos-form-modal", ORIGIN);

  it("lists it for POS with its one target, and not for admin", () => {
    expect(getListTemplatesText(ORIGIN, "pos")).toContain("- Targets: pos.home.modal.render");
    expect(getListTemplatesText(ORIGIN)).not.toContain("pos-form-modal");
  });

  it("gives the target and file, the locale file and the config snippet", () => {
    expect(text).toContain("| `pos.home.modal.render` | `~/extensions/pos-form-modal/src/FormModal.tsx` |");
    expect(text).toContain("#### `~/extensions/pos-form-modal/locales/en.default.json`");
    expect(text).toContain('module = "./src/FormModal.tsx"');
  });

  it("says which customer the form is about, and that the extension needs a tile to open it", () => {
    expect(text).toContain("shopify.cart.current.value.customer");
    expect(text).toContain("the extension also needs a tile target");
  });

  it("ends with validate for the modal's exact target and both checks for POS", () => {
    const nextSteps = text.slice(text.indexOf("## Next steps"));

    expect(nextSteps).toContain('`extensionTarget: "pos.home.modal.render"`');
    expect(nextSteps).toContain('`check_design` with `surface: "pos"` and `target: "pos.home.modal.render"`');
  });
});

describe("getTemplateText for the pages with a save bar", () => {
  it("shows the save bar and form field imports as the app gets them after shadcn add", () => {
    const text = getTemplateText("settings-page", ORIGIN);

    expect(text).toContain('from "@/hooks/use-save-bar-form"');
    expect(text).toContain('from "@/components/ui/form-fields"');
    expect(text).not.toContain("@/registry/extend-shopify");
  });

  it("names the registry items the detail page needs", () => {
    const text = getTemplateText("detail-page", ORIGIN);

    expect(text).toContain("npx shadcn@latest add @extend-shopify/detail-page");
    expect(text).toContain("- @extend-shopify/save-bar-form");
  });
});

describe("the empty state and onboarding templates", () => {
  it("lists both with their gallery links", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text).toContain("## empty-state");
    expect(text).toContain("- Gallery: http://polish.test/gallery/empty-state");
    expect(text).toContain("## onboarding");
    expect(text).toContain("- Gallery: http://polish.test/gallery/onboarding");
  });

  it("tells an agent when to use the empty state template and when the list page's own is enough", () => {
    const text = getTemplateText("empty-state", ORIGIN);

    expect(text).toContain("export function NothingYetPage(");
    expect(text).toContain("export function NoMatchesPage(");
    expect(text).toContain("The list page already has the nothing yet and no matches states built in");
    expect(text).toMatch(/## Rules it follows\n\n.*EMP-02/);
    expect(text).toContain("npx shadcn@latest add @extend-shopify/empty-state");
  });

  it("gives the import page code, the hook it needs and the drop zone", () => {
    const text = getTemplateText("import-page", ORIGIN);

    expect(text).toContain("export function ImportPage(");
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toContain("s-drop-zone");
    expect(text).toMatch(/## Rules it follows\n\n.*TAB-07/);
    expect(getListTemplatesText(ORIGIN)).toContain("## import-page");
    expect(getListTemplatesText(ORIGIN)).toContain("- Gallery: http://polish.test/gallery/import-page");
  });

  it("gives the onboarding code, the hook it needs and the step limit rule", () => {
    const text = getTemplateText("onboarding", ORIGIN);

    expect(text).toContain("export function OnboardingPage(");
    expect(text).toContain('from "@/hooks/use-wc"');
    expect(text).not.toContain("@/registry/extend-shopify");
    expect(text).toContain("- @extend-shopify/use-wc");
    expect(text).toMatch(/## Rules it follows\n\n.*ONB-01/);
  });
});

describe("the home page template", () => {
  it("lists it after onboarding, with its gallery link", () => {
    const text = getListTemplatesText(ORIGIN);

    expect(text.indexOf("## onboarding")).toBeLessThan(text.indexOf("## home-page"));
    expect(text).toContain("- Gallery: http://polish.test/gallery/home-page");
  });

  it("embeds the onboarding guide and offers theme extension status as an optional part", () => {
    const text = getTemplateText("home-page", ORIGIN);

    expect(text).toContain("export function HomePage(");
    expect(text).toContain('from "../onboarding/setup-guide"');
    expect(text).toContain("- @extend-shopify/onboarding");
    expect(text).toContain("export function ThemeExtensionStatus(");
    expect(text).toContain("shopify.app.extensions()");
    expect(text).toMatch(/## Rules it follows\n\n.*HOM-05/);
  });
});

describe("getTemplateText for the POS list with search", () => {
  const text = getTemplateText("pos-list-select", ORIGIN);

  it("lists it for POS with its one target, and not for admin", () => {
    expect(getListTemplatesText(ORIGIN, "pos")).toContain("- Targets: pos.home.modal.render");
    expect(getListTemplatesText(ORIGIN)).not.toContain("pos-list-select");
  });

  it("gives the target and file, the locale file, the config snippet and the minimum POS version", () => {
    expect(text).toContain("| `pos.home.modal.render` | `~/extensions/pos-list-select/src/ListModal.tsx` |");
    expect(text).toContain("#### `~/extensions/pos-list-select/locales/en.default.json`");
    expect(text).toContain('target = "pos.home.modal.render"');
    expect(text).toContain("11.17.0");
  });

  it("ends with validate for the modal's exact target and both checks for POS", () => {
    const nextSteps = text.slice(text.indexOf("## Next steps"));

    expect(nextSteps).toContain('`extensionTarget: "pos.home.modal.render"`');
    expect(nextSteps).toContain('`check_design` with `surface: "pos"` and `target: "pos.home.modal.render"`');
  });
});

describe("getTemplateText for the POS cart line discount", () => {
  const text = getTemplateText("pos-cart-line-action", ORIGIN);

  it("lists it for POS with both targets, and not for admin", () => {
    expect(getListTemplatesText(ORIGIN, "pos")).toContain("pos.cart.line-item-details.action.menu-item.render, pos.cart.line-item-details.action.render");
    expect(getListTemplatesText(ORIGIN)).not.toContain("pos-cart-line-action");
  });

  it("gives both files, the locale file and the cart calls", () => {
    expect(text).toContain("| `pos.cart.line-item-details.action.render` | `~/extensions/pos-cart-line-action/src/ActionModal.tsx` |");
    expect(text).toContain("setLineItemDiscount");
    expect(text).toContain("addLineItemProperties");
    expect(text).toContain('target = "pos.cart.line-item-details.action.menu-item.render"');
  });

  it("keeps the sample copy and the locale file saying the same things", () => {
    const sampleTexts = new Set(POS_CART_LINE_ACTION_TEMPLATE.sampleCopy.map((entry) => entry.text));
    const localeTexts = Object.values(cartLineLocale).flatMap((value) => (typeof value === "string" ? [value] : Object.values(value)));

    expect(localeTexts.filter((text) => !sampleTexts.has(text))).toEqual([]);
  });
});

describe("getTemplateText for the POS order items action", () => {
  const text = getTemplateText("pos-order-items-action", ORIGIN);

  it("lists it for POS with both order details targets, and not for admin", () => {
    expect(getListTemplatesText(ORIGIN, "pos")).toContain("pos.order-details.action.menu-item.render, pos.order-details.action.render");
    expect(getListTemplatesText(ORIGIN)).not.toContain("pos-order-items-action");
  });

  it("gives both files and tells the backend what to check", () => {
    expect(text).toContain("| `pos.order-details.action.render` | `~/extensions/pos-order-items-action/src/ActionModal.tsx` |");
    expect(text).toContain("Idempotency-Key");
    expect(text).toContain("HS256");
    expect(text).toContain("This is not a return");
  });

  it("keeps the sample copy and the locale file saying the same things", () => {
    const sampleTexts = new Set(POS_ORDER_ITEMS_ACTION_TEMPLATE.sampleCopy.map((entry) => entry.text));
    const localeTexts = Object.values(orderItemsLocale).flatMap((value) => (typeof value === "string" ? [value] : Object.values(value)));

    expect(localeTexts.filter((entry) => !sampleTexts.has(entry))).toEqual([]);
  });
});
