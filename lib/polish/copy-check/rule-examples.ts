import { type CopyRuleId } from "./copy-checks";
import { type CopyRole, type CopyString } from "./types";

export type CopyExample = {
  text: string;
  role?: CopyRole;
  earlierStrings?: CopyString[];
  appWordList?: unknown;
};

export type RuleExamples = { fails: CopyExample[]; passes: CopyExample[] };

const LEARN_MORE_LINK = { text: "Learn more", role: "button" } as const;

// Examples come from the Shopify content pages the rules cite (grammar and mechanics,
// voice and tone, alerts) wherever Shopify gives one. Test data only.
export const RULE_EXAMPLES = {
  "VOI-04": {
    fails: [{ text: "Every store succeeds with this app", role: "body" }, { text: "Most merchants win more", role: "heading" }],
    passes: [{ text: "Select all products", role: "body" }, { text: "Create a campaign to reach customers", role: "body" }],
  },
  "CON-03": {
    fails: [
      {
        text: "Add photos",
        role: "button",
        appWordList: { terms: [{ preferred: "image", synonyms: ["photo", "picture"] }] },
      },
      {
        text: "Delete these Rate cards",
        role: "body",
        appWordList: { terms: [{ preferred: "price list", synonyms: ["rate card"] }] },
      },
    ],
    passes: [
      { text: "Upload image", role: "button", appWordList: { terms: [{ preferred: "image", synonyms: ["photo"] }] } },
      { text: "Add a price list", appWordList: { terms: [{ preferred: "price list", synonyms: ["list", "rate card"] }] } },
      { text: "Add photos" },
    ],
  },
  "CON-04": {
    fails: [{ text: "Click to add product", role: "button" }, { text: "Please sign in", role: "button" }],
    passes: [{ text: "Add product", role: "button" }, { text: "Click to add product", role: "body" }],
  },
  "CON-09": {
    fails: [
      { text: "Click here", role: "button" },
      { text: "Want to learn more about how to set up your online store? Click here.", role: "body" },
      { text: "See the [guide](https://example.com) or read it [here](https://example.com/help)", role: "body" },
      { ...LEARN_MORE_LINK, earlierStrings: [LEARN_MORE_LINK] },
    ],
    passes: [
      { text: "Set up your store with a step-by-step guide", role: "button" },
      { ...LEARN_MORE_LINK },
      { text: "Reset password", role: "button", earlierStrings: [LEARN_MORE_LINK] },
    ],
  },
  "CON-10": {
    fails: [
      { text: "Show up where shoppers scroll, search, and shop with multichannel integration. [Learn more.](https://example.com)", role: "body" },
      { text: "<s-link href=\"/login\">Log in.</s-link>", role: "body" },
    ],
    passes: [
      { text: "Track customer behavior on your online store to improve your marketing. [Learn more](https://example.com)", role: "body" },
      { text: "[Forgot password?](https://example.com/reset)", role: "body" },
      { text: "Read the full guide to set up your store in minutes. [Open the full guide to see every step.](https://example.com)", role: "body" },
    ],
  },
  "GRM-01": {
    fails: [{ text: "Cancelled orders", role: "heading" }, { text: "Choose a colour", role: "body" }, { text: "Centre the image", role: "button" }],
    passes: [{ text: "Canceled orders", role: "heading" }, { text: "Choose a color", role: "body" }, { text: "Center the image", role: "button" }],
  },
  "GRM-02": {
    fails: [
      { text: "Create Purchase Order", role: "heading" },
      { text: "Add Product", role: "button" },
      { text: "Back To Orders", role: "button" },
    ],
    passes: [
      { text: "Create purchase order", role: "heading" },
      { text: "Add product", role: "button" },
      { text: "Orders in December", role: "heading" },
      { text: "Connect Google Analytics", role: "button" },
      { text: "Create Purchase Order", role: "body" },
    ],
  },
  "GRM-03": {
    fails: [
      { text: "Check your shopify balance", role: "body" },
      { text: "Go to the Admin to edit your Navigation", role: "body" },
      { text: "Enter your ZIP/Postal code", role: "label" },
      { text: "Open the Shopify Admin", role: "body" },
    ],
    passes: [
      { text: "Pay with Shopify Payments", role: "body" },
      { text: "Edit your navigation in the admin", role: "body" },
      { text: "Enter your ZIP/postal code", role: "label" },
      { text: "Open the Shopify admin", role: "body" },
    ],
  },
  "GRM-04": {
    fails: [{ text: "You can not undo this", role: "body" }, { text: "Do not close this page", role: "body" }, { text: "It is not available", role: "body" }],
    passes: [{ text: "You can’t undo this", role: "body" }, { text: "Don’t close this page", role: "body" }, { text: "Leave it as it is", role: "body" }],
  },
  "GRM-05": {
    fails: [
      { text: "**Settings**", role: "heading" },
      { text: "Are you sure you want to delete **{title}**?", role: "body" },
      { text: "<strong>Shopify Payments</strong> is on", role: "body" },
      { text: "**Add** **your** **products** now", role: "body" },
    ],
    passes: [
      { text: "After your first sale, PayPal will email you at **merchant@email.com** with instructions", role: "body" },
      { text: "Settings", role: "heading" },
    ],
  },
  "GRM-06": {
    fails: [
      { text: "Sell your products in person!", role: "heading" },
      { text: "Welcome. Let’s get started", role: "heading" },
      { text: "This is your online store dashboard where you can see all of your sales today", role: "heading" },
    ],
    passes: [{ text: "Sell your products in person", role: "heading" }, { text: "Online store dashboard", role: "heading" }, { text: "Welcome!", role: "body" }],
  },
  "GRM-07": {
    fails: [{ text: "Add products to collections so they’re easy to find.", role: "body" }, { text: "Product saved.", role: "toast" }],
    passes: [
      { text: "Add products to collections so they’re easy to find", role: "body" },
      { text: "Add products to collections. They’re easy to find.", role: "body" },
      { text: "Scroll for more, etc.", role: "body" },
    ],
  },
  "GRM-08": {
    fails: [{ text: "You’ve updated your product title!", role: "toast" }],
    passes: [{ text: "Product title updated", role: "toast" }],
  },
  "GRM-09": {
    fails: [{ text: "Reset password?", role: "button" }, { text: "Ready to publish?", role: "heading" }],
    passes: [{ text: "Reset password", role: "button" }, { text: "Delete “Why?” collection", role: "body" }],
  },
  "GRM-10": {
    fails: [
      { text: "Your store accepts payments with: GoCoin and Shopify Payments", role: "body" },
      { text: "My friends made me banana pancakes on my birthday; I’m happy", role: "body" },
    ],
    passes: [
      { text: "Correct the following payment information to continue:", role: "body" },
      { text: "Your store accepts payments with GoCoin and Shopify Payments", role: "body" },
      { text: "Status: draft", role: "label" },
      { text: "Open at 10:30 am daily", role: "body" },
    ],
  },
  "GRM-11": {
    fails: [{ text: "Zones & rates", role: "heading" }],
    passes: [{ text: "Zones and rates", role: "heading" }, { text: "Read the Q&A", role: "body" }, { text: "Fish &amp; chips", role: "body" }],
  },
  "GRM-12": {
    fails: [{ text: "Kit is an app that handles your online advertising, email marketing and social media", role: "body" }, { text: "Sort by date, status or total", role: "body" }],
    passes: [
      { text: "Kit is an app that handles your online advertising, email marketing, and social media", role: "body" },
      { text: "Sorry, you can add products and collections", role: "body" },
      { text: "Orders and customers", role: "body" },
    ],
  },
  "GRM-13": {
    fails: [{ text: "Don't leave this page", role: "body" }, { text: "Delete \"cat shirt\"", role: "body" }],
    passes: [{ text: "Don’t leave this page", role: "body" }, { text: "Delete “cat shirt”", role: "body" }, { text: "Frame is 5'10\" tall", role: "body" }],
  },
  "GRM-14": {
    fails: [{ text: "Wait for it... almost there", role: "body" }],
    passes: [{ text: "Almost there", role: "body" }, { text: "Loading orders...", role: "body" }, { text: "Loading…", role: "body" }],
  },
  "GRM-15": {
    fails: [
      { text: "Choose your theme’s design — colors, typography, and pictures", role: "body" },
      { text: "Show 5 – 10 products", role: "body" },
      { text: "Show 5-10 products", role: "body" },
      { text: "Pick a plan - then pay", role: "body" },
    ],
    passes: [
      { text: "Choose your theme’s colors, typography, and pictures—all in one place", role: "body" },
      { text: "Show 5–10 products", role: "body" },
      { text: "Call 1-514-555-1234", role: "body" },
      { text: "Opens 2024-12-11", role: "body" },
    ],
  },
  "GRM-16": {
    fails: [
      { text: "Start your free, no risk, 14 day trial", role: "body" },
      { text: "This is a high risk order", role: "body" },
      { text: "Add weight based shipping rates", role: "body" },
      { text: "Grow your e-commerce store", role: "body" },
      { text: "Set up a step by step guide", role: "body" },
    ],
    passes: [
      { text: "Start your free, no-risk, 14-day trial", role: "body" },
      { text: "This is a high-risk order", role: "body" },
      { text: "This order is high risk", role: "body" },
      { text: "Add weight-based shipping rates", role: "body" },
      { text: "Send an email", role: "body" },
      { text: "See updates in real time", role: "body" },
      { text: "Orders based on location", role: "body" },
    ],
  },
  "GRM-17": {
    fails: [{ text: "No results for {query}", role: "empty state" }, { text: "{{ product.title }} was deleted", role: "toast" }],
    passes: [
      { text: "No results for “{query}”", role: "empty state" },
      { text: "Order {orderNumber} was canceled", role: "toast" },
      { text: "Edit {title}", role: "heading" },
    ],
  },
  "GRM-18": {
    fails: [{ text: "You have five orders to fulfill", role: "body" }, { text: "Export 12000 orders", role: "body" }, { text: "Over 12k customers", role: "body" }, { text: "Costs $1500", role: "body" }],
    passes: [
      { text: "You have 5 orders to fulfill", role: "body" },
      { text: "Export 12,000 orders", role: "body" },
      { text: "Turn on two-step authentication", role: "body" },
      { text: "Since 2019", role: "body" },
      { text: "Order #10234 shipped", role: "body" },
    ],
  },
  "GRM-19": {
    fails: [
      { text: "Created 12/11/24", role: "body" },
      { text: "Ends December 11th", role: "body" },
      { text: "Ends 2024-12-11", role: "body" },
      { text: "Ends 11 Dec 2024", role: "body" },
      { text: "Since Sept 11", role: "body" },
    ],
    passes: [
      { text: "Ends December 11, 2024", role: "body" },
      { text: "Ends Dec 11, 2024", role: "body" },
      { text: "January 23–April 1", role: "body" },
    ],
  },
  "GRM-20": {
    fails: [
      { text: "Your package will arrive at 14:30", role: "body" },
      { text: "Ends at 10:30am", role: "body" },
      { text: "Ends at 10:30 PM", role: "body" },
      { text: "Today, 10:30 am", role: "body" },
      { text: "Dec 11, 2024 10:30 am", role: "body" },
      { text: "10:30 am, Oct 15, 2015", role: "body" },
    ],
    passes: [
      { text: "Your package will arrive at 12:35 pm", role: "body" },
      { text: "Yesterday at 10:30 am", role: "body" },
      { text: "Thursday, October 15, 2015 at 2:00 pm EDT", role: "body" },
      { text: "Ratio is 16:9", role: "body" },
    ],
  },
  "GRM-21": {
    fails: [{ text: "5 mins ago", role: "label" }, { text: "a few minutes ago", role: "label" }, { text: "3 days ago", role: "label" }],
    passes: [
      { text: "Just now", role: "label" },
      { text: "13 minutes ago", role: "label" },
      { text: "Friday at 10:30 am", role: "label" },
      { text: "Aug 14, 2016", role: "label" },
    ],
  },
  "GRM-22": {
    fails: [{ text: "USD$10,000", role: "body" }, { text: "Total USD 250", role: "body" }, { text: "Costs US$5", role: "body" }],
    passes: [{ text: "$10,000 USD", role: "body" }, { text: "Costs $5", role: "body" }, { text: "Currency: USD", role: "label" }],
  },
  "GRM-23": {
    fails: [
      { text: "Weighs 3.4lb", role: "body" },
      { text: "Weighs 4 lbs", role: "body" },
      { text: "Weighs 2-3/8 lb", role: "body" },
      { text: "Size 1.875 cm × 3.375 cm × 13.625 cm", role: "body" },
      { text: "Price $100/ m", role: "body" },
    ],
    passes: [
      { text: "Weighs 3.4 lb", role: "body" },
      { text: "Weighs 2.375 lb", role: "body" },
      { text: "Size 11.875 × 3.375 × 13.625 cm", role: "body" },
      { text: "Price $100/m", role: "body" },
    ],
  },
  "GRM-24": {
    fails: [{ text: "$50.00+", role: "label" }, { text: ">100", role: "label" }, { text: "$50.00 or less", role: "label" }, { text: "Orders over 100+", role: "label" }],
    passes: [{ text: "$50.00 and up", role: "label" }, { text: "100 or more", role: "label" }, { text: "$0.00–$49.99", role: "label" }],
  },
  "GRM-27": {
    fails: [
      { text: "Your store must be located in the US", role: "body" },
      { text: "Ships to the US and Canada", role: "body" },
      { text: "U.S. currency", role: "body" },
      { text: "Based in the USA", role: "body" },
    ],
    passes: [
      { text: "Your store must be located in the United States", role: "body" },
      { text: "Pinterest requires your store to use US currency", role: "body" },
      { text: "Choose a US state", role: "body" },
    ],
  },
  "WRD-03": {
    fails: [{ text: "Loading orders...", role: "body" }, { text: "Saving…", role: "button" }, { text: "Loading... please wait", role: "body" }],
    passes: [{ text: "Loading orders", role: "body" }, { text: "Saving", role: "button" }, { text: "Wait for it...", role: "body" }],
  },
  "WRD-10": {
    fails: [
      { text: "Searching all orders", role: "placeholder" },
      { text: "Search...", role: "placeholder" },
      { text: "Search", role: "placeholder" },
      { text: "Find orders", role: "placeholder" },
      { text: "Search for orders", role: "placeholder" },
      { text: "Start typing to search for files", role: "placeholder" },
    ],
    passes: [{ text: "Search orders", role: "placeholder" }, { text: "Enter your email", role: "placeholder" }, { text: "Searching all orders", role: "body" }],
  },
  "ACT-09": {
    fails: [
      { text: "New order", role: "button" },
      { text: "Save product.", role: "button" },
      { text: "Add the tags", role: "button" },
      { text: "Yes", role: "button" },
      { text: "Products", role: "button" },
    ],
    passes: [
      { text: "Create order", role: "button" },
      { text: "Save", role: "button" },
      { text: "Add tags", role: "button" },
      { text: "New order", role: "body" },
      { text: "Learn more", role: "button" },
    ],
  },
  "ACT-14": {
    fails: [{ text: "Product edit", role: "button" }, { text: "Discount delete", role: "button" }],
    passes: [
      { text: "Edit product", role: "button" },
      { text: "Rename", role: "button" },
      { text: "Duplicate", role: "button" },
      { text: "Bulk edit", role: "button" },
      { text: "Back to orders", role: "button" },
    ],
  },
  "TAB-15": {
    fails: [
      { text: "Using Shopify Payments in your store provides the following benefits\n- Avoids the hassle of a gateway\n- Tracks your payout schedule", role: "body" },
      { text: "Pick one of these options:\n- Hidden\n- optional\n- Required", role: "body" },
      { text: "You can add a custom domain in the following ways:\n- Buying it,\n- Transferring it;", role: "body" },
      { text: "You can add a custom domain in the following ways:\n- Hidden\n- Buying the domain directly through your Shopify store", role: "body" },
    ],
    passes: [
      {
        text: "Using Shopify Payments in your store provides the following benefits:\n- Avoids the hassle of setting up a gateway\n- Tracks your payout schedule\n- Minimizes lost sales from chargebacks",
        role: "body",
      },
      { text: "Company name\nHidden", role: "body" },
    ],
  },
  "FRM-14": {
    fails: [{ text: "If the customer abandons their checkout, send them an email reminder to complete their order:", role: "label" }],
    passes: [
      { text: "If the customer abandons their checkout, send them an email reminder to complete their order", role: "label" },
      { text: "Correct the following payment information to continue:", role: "body" },
    ],
  },
  "FRM-16": {
    fails: [{ text: "Start typing to search for files…", role: "placeholder" }, { text: "Search...", role: "placeholder" }],
    passes: [{ text: "Search files", role: "placeholder" }, { text: "Loading…", role: "body" }],
  },
  "ERR-15": {
    fails: [
      { text: "Bad request. Invalid product weight", role: "error" },
      { text: "Error 500", role: "error" },
      { text: "Fatal error while saving", role: "toast" },
      { text: "ERR_CONNECTION_RESET", role: "error" },
    ],
    passes: [
      { text: "Product weight needs to be positive. Change the product weight to be greater than or equal to 0 and try again.", role: "error" },
      { text: "Invalid discount codes are common", role: "body" },
      { text: "Order 500 shipped", role: "error" },
    ],
  },
  "ERR-16": {
    fails: [{ text: "Whoops, we hit a snag on our end", role: "error" }, { text: "Uh oh, the gremlins struck :(", role: "toast" }],
    passes: [{ text: "The product couldn’t be saved. Check your connection and try again.", role: "error" }, { text: "Uh oh", role: "body" }],
  },
  "POS-ACT-01": {
    fails: [
      { text: "OK", role: "button" },
      { text: "Submit", role: "button" },
      { text: "submit", role: "button" },
      { text: " ok ", role: "button" },
    ],
    passes: [
      { text: "Save customer", role: "button" },
      { text: "Process payment", role: "button" },
      { text: "Submit order", role: "button" },
      { text: "OK", role: "body" },
    ],
  },
} satisfies Record<CopyRuleId, RuleExamples>;
