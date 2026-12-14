import { type TemplateEntry } from "./catalogue";

const EXTENSION_FOLDER = "~/extensions/pos-detail-block";

/** One native screen that takes a block: the block target, the context API that tells the block which record it sits on, and what that API gives. */
export type DetailBlockScreen = { screen: string; target: string; contextApi: string; member: string; gives: string };

/**
 * Every block target in the 2026-10 package that Shopify documents, with the API that gives it a record.
 * The context APIs hand out ids and names, never records: fetch the rest with the Direct API (POS-TGT-13).
 * A test compares this list with pos-targets.ts and with the package types.
 */
export const DETAIL_BLOCK_SCREENS: readonly DetailBlockScreen[] = [
  { screen: "Customer", target: "pos.customer-details.block.render", contextApi: "CustomerApi", member: "shopify.customer", gives: "id" },
  { screen: "Product", target: "pos.product-details.block.render", contextApi: "ProductApi", member: "shopify.product", gives: "id, variantId" },
  { screen: "Order", target: "pos.order-details.block.render", contextApi: "OrderApi", member: "shopify.order", gives: "id, name, customerId (when the order has a customer)" },
  { screen: "Draft order", target: "pos.draft-order-details.block.render", contextApi: "DraftOrderApi", member: "shopify.draftOrder", gives: "id, name, customerId (when the draft has a customer)" },
  { screen: "Post-purchase", target: "pos.purchase.post.block.render", contextApi: "OrderApi", member: "shopify.order", gives: "id, name, customerId (when the order has a customer)" },
  { screen: "Register", target: "pos.register-details.block.render", contextApi: "CashDrawerApi", member: "shopify.cashDrawer", gives: "open() only, no record id" },
];

function describeScreen({ screen, target, member, gives }: DetailBlockScreen): string {
  return `${screen} screen, ${target}: read ${member}, which gives ${gives}.`;
}

export const POS_DETAIL_BLOCK_TEMPLATE = {
  name: "pos-detail-block",
  title: "POS detail screen block",
  surface: "pos",
  whenToUse:
    "A short panel on a native POS detail screen that shows facts about the record staff are looking at, with one action. This one sits on the customer screen and shows loyalty tier and points, with a Redeem points action that asks for a confirm. Use it to put status next to what staff are already reading, and keep the work itself in a modal.",
  notes: [
    "Built from Shopify's pos_block scaffold, written in Preact with s-* components on API version 2026-10. Preact and s-* only: no import from @shopify/ui-extensions-react or @shopify/ui-extensions/point-of-sale, no reactExtension and no onPress (POS-TGT-12). The minimum POS version for web components is 10.19, and the Direct API needs 10.6 or later.",
    "The block is s-pos-block with a short heading (Loyalty, not Details). It shows status and facts and holds one secondary action, in the secondary-actions slot. Anything bigger belongs in a modal or a menu item.",
    "A block target allows 14 components only: badge, box, button, date picker, date spinner, heading, icon, image, modal, pos block, section, stack, text and time picker. No spinner, banner, empty state, list or text field, so a bad component replaces the whole extension with an error screen on the device (POS-TGT-01, POS-BLK-06).",
    "Loading, empty and error are plain text beside an icon, inside an s-section. Loading is a clock icon and one line. Empty is an info icon and a line that names the customer. Error is a critical alert icon with a short line, a second line that says what to do, and a Try again button. Put the icon and text side by side in an inline s-stack, never inside s-text (POS-BLK-15). Keep that text short: an inline stack wraps, so a long line drops below its icon.",
    "The block reads the customer id from shopify.customer.id. The context APIs give ids, not records, so the name, tier and points come from the Direct API: fetch(\"shopify:admin/api/graphql.json\") with a GraphQL query (POS-TGT-13). The query and the mutation are validated against Admin API 2026-10.",
    "Declare read_customers and write_customers in the app's TOML. The loyalty tier and points live in customer metafields with the namespace loyalty and the keys tier and points. Change those names, or swap the metafield calls for your own backend, to fit your loyalty program.",
    "Every request has a loading state, error handling, a timeout and a fallback (POS-FDB-15). Handle three kinds of failure: the network (fetch rejects), GraphQL errors (the top-level errors list, which can arrive with status 200) and userErrors on the mutation, which also arrive with status 200.",
    "Redeem points opens an s-modal with command and commandFor, with a heading, a Cancel button in the secondary actions and one primary action (POS-MOD-01, POS-MOD-02, POS-MOD-04, POS-ACT-08). The modal has no documented close call, so the primary button hides it with command and runs the work. The block then shows a Redeeming line, and ends with a toast that names the customer.",
    "The mutation sends compareDigest, so Shopify refuses the change when the balance moved since the block read it, for example after a redeem on another device. Any failure shows a critical line and loads the balance again, because a request that timed out may still have gone through. The line says redeeming did not finish, never that the points were not redeemed.",
    "Change REDEEM_POINTS in Block.tsx for your own rule, and keep the copy in the locale file in step. The points_amount plural key makes every sentence that names an amount read right for one point and for many.",
    "Loyalty rules belong on a server. This template writes the balance straight from the device to show the whole flow. If your program has fraud limits, rewards or ledgers, replace the mutation with a call to your own backend (App authentication) and keep the confirm and the error handling.",
    "A badge shows the tier and nothing else: a word, next to what it describes, never tappable (POS-FDB-10, POS-FDB-11). The badge tone follows the meaning of its words.",
    "Every string goes through shopify.i18n.translate() and lives in locales/en.default.json, with that file as the default locale. The locale file also holds the extension's name (t:name in shopify.extension.toml).",
    "The files go in the extension folder that `shopify app generate extension` created. Do not hand-write shopify.extension.toml: the CLI writes it, with a uid and a handle that must stay. Add the target from the config snippet. The registry item does not install it.",
    "A component with a bad property replaces the whole extension with an error screen on the device. Run the Shopify Dev MCP's validate on Block.tsx with its exact target, then check on a device. The gallery preview is approximate.",
    "To put the block on another screen, change the target in the toml and in the type reference of shopify.d.ts, and read that screen's context API. The blocks of the other native screens, one line each:",
    ...DETAIL_BLOCK_SCREENS.map(describeScreen),
    "Every block target gives the Action API. The Cart API comes with the customer, product, order and draft order screens.",
  ],
  sampleCopy: [
    { role: "heading", text: "Loyalty status" },
    { role: "heading", text: "Loyalty" },
    { role: "label", text: "Tier" },
    { role: "label", text: "No tier yet" },
    { role: "label", text: "Points" },
    { role: "body", text: "{{points}} point" },
    { role: "body", text: "{{points}} points" },
    { role: "body", text: "Redeeming starts at {{amount}}" },
    { role: "button", text: "Redeem points" },
    { role: "body", text: "Loading loyalty details" },
    { role: "empty state", text: "{{name}} has no loyalty points yet" },
    { role: "error", text: "Loyalty details didn’t load" },
    { role: "body", text: "Check the connection, then try again" },
    { role: "button", text: "Try again" },
    { role: "body", text: "Redeeming {{amount}}" },
    { role: "error", text: "Redeeming didn’t finish" },
    { role: "body", text: "Check the balance before you try again" },
    { role: "heading", text: "Redeem {{amount}}" },
    { role: "body", text: "This takes {{amount}} off {{name}}’s balance of {{balance}}" },
    { role: "button", text: "Redeem {{amount}}" },
    { role: "button", text: "Cancel" },
    { role: "toast", text: "{{amount}} redeemed for {{name}}" },
  ],
  ruleIds: [
    "POS-TGT-01",
    "POS-TGT-04",
    "POS-TGT-11",
    "POS-TGT-12",
    "POS-TGT-13",
    "POS-BLK-01",
    "POS-BLK-02",
    "POS-BLK-03",
    "POS-BLK-04",
    "POS-BLK-06",
    "POS-BLK-07",
    "POS-BLK-08",
    "POS-BLK-09",
    "POS-BLK-15",
    "POS-MOD-01",
    "POS-MOD-02",
    "POS-MOD-04",
    "POS-ACT-01",
    "POS-ACT-02",
    "POS-ACT-08",
    "POS-FDB-10",
    "POS-FDB-11",
    "POS-FDB-15",
    "POS-CPY-01",
    "POS-CPY-02",
    "POS-CPY-05",
    "ACT-09",
    "CON-04",
    "GRM-02",
    "GRM-04",
    "GRM-07",
    "GRM-13",
    "VOI-10",
    "WRD-05",
    "WRD-07",
  ],
  keptExceptions: [],
  registryDependencies: [],
  galleryPath: "/gallery/pos-detail-block",
  codeSource: "pos-detail-block",
  optionalParts: [],
  extension: {
    apiVersion: "2026-10",
    minimumPosVersion: "10.19",
    targets: [{ target: "pos.customer-details.block.render", file: `${EXTENSION_FOLDER}/src/Block.tsx` }],
    localeFile: `${EXTENSION_FOLDER}/locales/en.default.json`,
    configSnippet: [
      'api_version = "2026-10"',
      "",
      "[[extensions.targeting]]",
      'module = "./src/Block.tsx"',
      'target = "pos.customer-details.block.render"',
    ].join("\n"),
  },
} satisfies TemplateEntry;
