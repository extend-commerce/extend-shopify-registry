import { type TemplateEntry } from "./catalogue";

const EXTENSION_FOLDER = "~/extensions/pos-action-menu-item";

/** One native screen that takes an action menu item and its modal, with what its context API gives. */
export type ScreenTargets = {
  screen: string;
  menuItemTarget: string;
  modalTarget: string;
  /** What `shopify` holds for this screen, besides the standard APIs. */
  contextApi: string;
};

/** The screen the template ships for comes first. The others are the same pair of targets with another context API. */
export const SCREEN_TARGETS: readonly ScreenTargets[] = [
  {
    screen: "Customer details",
    menuItemTarget: "pos.customer-details.action.menu-item.render",
    modalTarget: "pos.customer-details.action.render",
    contextApi: "shopify.customer gives the id. shopify.cart is there too.",
  },
  {
    screen: "Cart line item",
    menuItemTarget: "pos.cart.line-item-details.action.menu-item.render",
    modalTarget: "pos.cart.line-item-details.action.render",
    contextApi: "shopify.cartLineItem gives the line item to read: uuid, title, quantity, price, variantId, productId, discounts and properties. Change it through shopify.cart.",
  },
  {
    screen: "Draft order details",
    menuItemTarget: "pos.draft-order-details.action.menu-item.render",
    modalTarget: "pos.draft-order-details.action.render",
    contextApi: "shopify.draftOrder gives id, name and customerId when the draft has a customer. shopify.cart is there too.",
  },
  {
    screen: "Order details",
    menuItemTarget: "pos.order-details.action.menu-item.render",
    modalTarget: "pos.order-details.action.render",
    contextApi: "shopify.order gives id, name and customerId when the order has a customer. shopify.cart is there too.",
  },
  {
    screen: "Product details",
    menuItemTarget: "pos.product-details.action.menu-item.render",
    modalTarget: "pos.product-details.action.render",
    contextApi: "shopify.product gives id and variantId. shopify.cart is there too.",
  },
  {
    screen: "Post-purchase",
    menuItemTarget: "pos.purchase.post.action.menu-item.render",
    modalTarget: "pos.purchase.post.action.render",
    contextApi: "shopify.order gives id, name and customerId when the order has a customer. There is no shopify.cart.",
  },
  {
    screen: "Register details",
    menuItemTarget: "pos.register-details.action.menu-item.render",
    modalTarget: "pos.register-details.action.render",
    contextApi: "shopify.cashDrawer opens the drawer. No id is given and there is no shopify.cart.",
  },
];

function describeScreen({ screen, menuItemTarget, modalTarget, contextApi }: ScreenTargets): string {
  return `${screen}: menu item ${menuItemTarget}, modal ${modalTarget}. ${contextApi}`;
}

export const POS_ACTION_MENU_ITEM_TEMPLATE: TemplateEntry = {
  name: "pos-action-menu-item",
  title: "POS action menu item and modal",
  surface: "pos",
  whenToUse:
    "An action on a native POS detail screen: a menu item that names what happens to this customer, order or product, and a full-screen modal that loads data, does the work and ends with a toast. Use it to change a record from the screen where staff already are, such as updating a customer's loyalty tier.",
  notes: [
    "Built from Shopify's pos_action scaffold and the subscriptions reference app, written in Preact with s-* components on API version 2026-10. Preact and s-* only: no import from @shopify/ui-extensions-react or @shopify/ui-extensions/point-of-sale, no reactExtension and no onPress (POS-TGT-12). The minimum POS version for web components is 10.19, and 10.6 for Direct API access.",
    "The template ships for the customer details screen: a menu item (MenuItem.tsx, pos.customer-details.action.menu-item.render) and the modal it opens (ActionModal.tsx, pos.customer-details.action.render). Every native detail screen has the same pair. The screens below tell you which targets and context API to use for another one.",
    "A menu item target allows one s-button and nothing else. The button's click handler calls shopify.action.presentModal() and does no work of its own. The modal target that matches the menu item opens.",
    "The label names what happens to this object (Update loyalty tier), never the app (Customer app). Not verified: how POS gets the label of a menu item. Shopify's scaffold and docs example render an s-button with no text, and nothing says where the label comes from. This template puts the label in the button as text and also in the extension's name (locales/en.default.json), so staff read the same words either way. Check the label on a device.",
    "You can leave the menu item out. Delete MenuItem.tsx and its targeting block, and POS supplies a default menu item that opens the modal (POS-TGT-14). Keep MenuItem.tsx when you want a label of your own.",
    "The customer API gives the customer's id as a number and nothing else (POS-TGT-13). The modal turns it into a global id and reads the name and the current tier through fetch(\"shopify:admin/api/graphql.json\"). Direct API access needs the read_customers and write_customers access scopes in the app's TOML file. The tier lives in the customer metafield custom.loyalty_tier. Change TIER_METAFIELD and TIERS in ActionModal.tsx to match your shop.",
    "The modal shows a spinner with its work named while the tier loads. Save stays off until the customer has loaded and staff pick a tier that differs from the current one. While the save runs its button shows loading, which also stops a double tap.",
    "Every request is checked three ways: the request can fail, which gives a connection reason. The answer can carry GraphQL errors, such as a missing access scope. The mutation can carry userErrors, which means Shopify refused the change. Each one shows its message. A request that gets no answer in 10 seconds counts as failed. A failed save puts a critical banner above the form. It says the update did not finish, not that nothing changed, because a request that timed out may still have gone through. Saving the same tier twice does no harm. A failed load shows an empty state with a Try again button (POS-FDB-22). Anything staff must act on stays on screen, not in a toast (POS-FDB-06).",
    "A saved tier ends with a toast that names the customer and the tier (POS-FDB-07), then the modal closes with window.close() and staff are back on the customer screen.",
    "Offline: Shopify's list of targets that run without a network does not include the customer details screen, and Direct API access does not work offline, so this template does not set runs_offline. POS may not open this screen without a network at all. When the connection drops while the modal is open, the modal reads the Connectivity API, says what is unavailable and what staff can do, and loads again when the connection returns.",
    "The menu item and the modal run as separate screens that share nothing in memory (POS-NAV-06). Each one reads what it needs for itself.",
    "Every string goes through shopify.i18n.translate() and lives in locales/en.default.json, with that file as the default locale. The locale file also holds the extension's name (t:name in shopify.extension.toml).",
    "The files go in the extension folder that `shopify app generate extension` created. Do not hand-write shopify.extension.toml: the CLI writes it, with a uid and a handle that must stay. Add the two targets from the config snippet. The registry item does not install it.",
    "Using another screen: change the two target names in the config snippet and in shopify.d.ts, and replace shopify.customer.id in ActionModal.tsx with that screen's context API. The context APIs give ids, so fetch the details. The screens, their targets and what each context API gives:",
    ...SCREEN_TARGETS.map(describeScreen),
    "A component with a bad property replaces the whole extension with an error screen on the device. Run the Shopify Dev MCP's validate on both files with their exact targets, then check on a device. The gallery preview is approximate.",
  ],
  sampleCopy: [
    { role: "heading", text: "Update loyalty tier" },
    { role: "button", text: "Update loyalty tier" },
    { role: "body", text: "Loading loyalty tier" },
    { role: "body", text: "{{name}} is on the {{tier}} tier" },
    { role: "body", text: "{{name}} has no loyalty tier yet" },
    { role: "heading", text: "Choose a new tier" },
    { role: "label", text: "Bronze" },
    { role: "label", text: "Silver" },
    { role: "label", text: "Gold" },
    { role: "label", text: "Platinum" },
    { role: "button", text: "Save loyalty tier" },
    { role: "toast", text: "Loyalty tier updated to {{tier}} for {{name}}" },
    { role: "heading", text: "Loyalty tier update didn’t finish" },
    { role: "error", text: "Try saving again. Details: {{reason}}" },
    { role: "heading", text: "Loyalty tier didn’t load" },
    { role: "error", text: "Check the connection and try again. Details: {{reason}}" },
    { role: "button", text: "Try again" },
    { role: "heading", text: "You’re offline" },
    { role: "empty state", text: "Loyalty tiers can’t be viewed or changed without a connection. This screen loads again when the connection returns." },
    { role: "error", text: "The connection dropped" },
    { role: "error", text: "Shopify took too long to answer" },
    { role: "error", text: "Shopify’s server returned an error" },
    { role: "error", text: "Shopify’s answer wasn’t what this extension expected" },
    { role: "error", text: "Shopify has no customer with this ID" },
  ],
  ruleIds: [
    "POS-TGT-01",
    "POS-TGT-03",
    "POS-TGT-04",
    "POS-TGT-05",
    "POS-TGT-11",
    "POS-TGT-12",
    "POS-TGT-13",
    "POS-TGT-14",
    "POS-MOD-08",
    "POS-MOD-10",
    "POS-MOD-13",
    "POS-MOD-14",
    "POS-MOD-16",
    "POS-MOD-17",
    "POS-ACT-01",
    "POS-ACT-02",
    "POS-ACT-03",
    "POS-ACT-04",
    "POS-ACT-05",
    "POS-ACT-09",
    "POS-FDB-05",
    "POS-FDB-06",
    "POS-FDB-07",
    "POS-FDB-08",
    "POS-FDB-15",
    "POS-FDB-22",
    "POS-FDB-23",
    "POS-CPY-01",
    "POS-CPY-02",
    "POS-CPY-05",
    "POS-TCH-01",
    "POS-TCH-02",
    "POS-TCH-03",
    "POS-TCH-04",
    "POS-OFF-03",
    "POS-ACC-01",
    "ACT-09",
    "CON-04",
    "ERR-15",
    "ERR-16",
    "GRM-02",
    "GRM-04",
    "GRM-07",
    "GRM-13",
    "VOI-10",
    "WRD-01",
    "WRD-05",
    "WRD-07",
  ],
  keptExceptions: [],
  registryDependencies: [],
  galleryPath: "/gallery/pos-action-menu-item",
  codeSource: "pos-action-menu-item",
  optionalParts: [],
  pos: {
    apiVersion: "2026-10",
    minimumPosVersion: "10.19",
    targets: [
      { target: "pos.customer-details.action.menu-item.render", file: `${EXTENSION_FOLDER}/src/MenuItem.tsx` },
      { target: "pos.customer-details.action.render", file: `${EXTENSION_FOLDER}/src/ActionModal.tsx` },
    ],
    localeFile: `${EXTENSION_FOLDER}/locales/en.default.json`,
    configSnippet: [
      'api_version = "2026-10"',
      "",
      "[[extensions.targeting]]",
      'module = "./src/MenuItem.tsx"',
      'target = "pos.customer-details.action.menu-item.render"',
      "",
      "[[extensions.targeting]]",
      'module = "./src/ActionModal.tsx"',
      'target = "pos.customer-details.action.render"',
    ].join("\n"),
  },
};
