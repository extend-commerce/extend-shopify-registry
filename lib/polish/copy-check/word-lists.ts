// Words the copy checks match against. Pure data: edit the lists, not the checks.

export const CANONICAL_SHOPIFY_NAMES = [
  "Shopify",
  "Shopify admin",
  "Shopify POS",
  "Shopify Payments",
  "Shopify Flow",
  "Shopify Markets",
  "Shopify Plus",
  "Shopify Balance",
  "Shopify Capital",
  "Shopify Email",
  "Shopify Inbox",
  "Shopify Collective",
  "Shopify Tax",
  "Shopify Shipping",
  "Shopify Audiences",
  "Shopify Magic",
  "Shopify Fulfillment Network",
  "Shopify Installments",
  "Shopify App Store",
  "Shop Pay",
  "Shop Pay Installments",
  "Shop app",
] as const;

// Names that keep their capitals in a heading or button. The check never judges these.
export const KNOWN_NAMES = [
  ...CANONICAL_SHOPIFY_NAMES,
  "Online Store",
  "Google Analytics",
  "Google Ads",
  "Google Pay",
  "Google Drive",
  "Google Sheets",
  "Google",
  "Facebook",
  "Instagram",
  "TikTok",
  "Pinterest",
  "Meta",
  "YouTube",
  "WhatsApp",
  "Apple Pay",
  "PayPal",
  "Stripe",
  "Klarna",
  "Afterpay",
  "Klaviyo",
  "Mailchimp",
  "Slack",
  "Zapier",
  "QuickBooks",
  "Xero",
  "Amazon",
  "eBay",
  "Etsy",
  "WooCommerce",
  "FedEx",
  "UPS",
  "USPS",
  "DHL",
  "Canada Post",
  "Royal Mail",
  "GraphQL",
  "JavaScript",
  "TypeScript",
] as const;

export const CAPITALISED_MONTHS_AND_DAYS = new Set([
  "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
]);

// Small words that are never capitalised mid-heading in sentence case.
export const SMALL_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "nor", "of", "to", "in", "on", "at", "by", "for", "with", "from", "into",
  "onto", "as", "vs", "via", "your", "our", "their", "my", "this", "that", "these", "those", "it", "is", "are",
  "be", "you", "all", "any", "more", "less", "per", "up", "out", "off", "over", "about", "before", "after",
  "between", "than", "if",
]);

// Everyday admin nouns. Capitalised in the middle of a heading or button, they mean title case.
export const COMMON_ADMIN_WORDS = new Set([
  "product", "products", "order", "orders", "customer", "customers", "collection", "collections", "discount",
  "discounts", "variant", "variants", "inventory", "shipping", "payment", "payments", "report", "reports",
  "setting", "settings", "tag", "tags", "image", "images", "page", "pages", "message", "messages", "status",
  "filter", "filters", "view", "views", "template", "templates", "item", "items", "details", "detail", "name",
  "title", "description", "price", "prices", "currency", "domain", "account", "app", "apps", "store", "stores",
  "location", "locations", "rate", "rates", "rule", "rules", "notification", "notifications", "email", "emails",
  "address", "addresses", "method", "methods", "type", "types", "option", "options", "list", "lists", "label",
  "labels", "note", "notes", "draft", "drafts", "file", "files", "data", "plan", "plans", "user", "users",
  "staff", "team", "theme", "themes", "code", "codes", "gift", "card", "cards", "cart", "checkout", "return",
  "returns", "refund", "refunds", "invoice", "invoices", "tax", "taxes", "vendor", "vendors", "category",
  "categories", "group", "groups", "segment", "segments", "import", "export", "summary", "overview",
  "analytics", "navigation", "admin", "blog", "blogs", "link", "links", "menu", "menus", "section", "sections",
  "field", "fields", "value", "values", "key", "keys", "token", "tokens", "integration", "integrations",
  "channel", "channels", "market", "markets", "language", "languages", "translation", "translations", "content",
  "media", "video", "videos", "text", "button", "buttons", "record", "records", "history", "activity", "log",
  "logs", "event", "events", "task", "tasks", "job", "jobs", "request", "requests", "quote", "quotes",
  "subscription", "subscriptions", "policy", "policies", "review", "reviews", "rating", "ratings", "bundle",
  "bundles", "metafield", "metafields", "dashboard", "dashboards", "feature", "features", "purchase", "program", "programs", "reward", "rewards", "point", "points", "coupon",
  "coupons", "campaign", "campaigns", "audience", "audiences", "subscriber", "subscribers", "newsletter", "widget",
  "widgets", "banner", "banners", "form", "forms", "survey", "surveys", "warehouse", "warehouses", "supplier",
  "suppliers", "fulfillment", "delivery", "pickup", "carrier", "carriers", "zone", "zones", "tier", "tiers",
  "wishlist", "comment", "comments", "ticket", "tickets", "article", "articles", "post", "posts", "redirect",
  "redirects", "snippet", "snippets", "webhook", "webhooks",
  "balance", "payout", "payouts", "transaction", "transactions", "shipment", "shipments", "package",
  "packages", "profile", "profiles", "permission", "permissions", "role", "roles", "password", "step", "steps",
]);

export const BUTTON_STARTS_THAT_ARE_NOT_VERBS = new Set([
  "the", "a", "an", "your", "my", "our", "this", "that", "these", "those", "new", "yes", "no", "ok", "okay",
]);

export const WEAK_OR_PASSIVE_BUTTON_STARTS = new Set([
  "click", "please", "tap", "press", "let's", "let’s", "you", "we", "i", "here", "is", "are", "was", "were",
  "be", "been", "being", "has", "have", "had",
]);

export const BUTTON_MODIFIERS_BEFORE_A_VERB = new Set([
  "bulk", "quick", "mass", "batch", "auto", "manual", "advanced", "inline",
]);

// Verbs a button or menu action can start with. A first word outside this list is not judged.
export const STRONG_VERBS = new Set([
  "accept", "activate", "add", "adjust", "allow", "apply", "approve", "archive", "assign", "authorize",   "block", "browse", "buy", "calculate", "cancel", "capture", "change", "charge", "check", "choose", "clear",
  "close", "collapse", "compare", "complete", "configure", "confirm", "connect", "continue", "convert", "copy",
  "create", "customize", "decline", "delete", "deny", "deselect", "disable", "disconnect", "discard", "dismiss",
  "download", "draft", "duplicate", "edit", "email", "enable", "enter", "expand", "export", "fetch", "fill",
  "filter", "finish", "fix", "fulfill", "generate", "get", "go", "hide", "import", "install", "invite", "join",
  "keep", "learn", "leave", "link", "list", "load", "log", "manage", "mark", "merge", "move", "notify", "open",
  "order", "pause", "pay", "pick", "preview", "print", "publish", "reactivate", "read", "receive", "record",
  "refresh", "refund", "reject", "reload", "remove", "rename", "reorder", "replace", "reply", "report", "request",
  "resend", "reset", "restart", "restock", "restore", "resume", "retry", "return", "review", "revoke", "run",
  "save", "schedule", "search", "see", "select", "send", "set", "share", "show", "sign", "skip", "sort", "split",
  "start", "stop", "submit", "subscribe", "switch", "sync", "tag", "take", "test", "transfer", "translate", "try",
  "turn", "undo", "uninstall", "unpublish", "unsubscribe", "update", "upgrade", "upload", "use", "verify", "view",
  "visit", "write", "contact", "explore", "discover", "watch", "play", "pin", "unpin", "follow", "rate", "attach",
  "ask", "call", "chat", "claim", "redeem", "track",
]);

export const SUCCESS_CLAIM_WORDS = [
  "succeed", "succeeds", "success", "successful", "win", "wins", "winning", "thrive", "thrives", "growth",
];

export const GENERALISING_WORDS = ["every", "all", "most", "always", "everyone", "everything"];

export const ERROR_SCARY_TERMS = [
  "bad request", "forbidden", "fatal", "expectation failed", "unresolved", "invalid", "malformed", "unauthorized",
  "illegal", "exception", "internal server error", "stack trace",
];

export const ERROR_IDIOMS = [
  "uh oh", "uh-oh", "whoops", "yikes", "oh no", "oh dear", "houston", "bummer", "our bad", "hang tight",
  "hit a snag", "hiccup", "glitch", "gremlins", "haywire", "kaput", "bear with us", "under the hood",
  "behind the scenes", "bit the dust", "piece of cake", "touch base", "on our end", "at the end of the day",
  "ball is in your court", "back to square one", "out of the blue", "give it another shot", "give it a shot",
  "give it a go", "blip", "off the rails", "haha", "lol",
];

export const LOADING_WORDS = [
  "loading", "saving", "updating", "searching", "processing", "fetching", "importing", "exporting", "creating",
  "deleting", "syncing", "uploading", "downloading", "sending", "generating", "publishing", "applying",
  "working", "waiting", "please wait",
];

export const CURRENCY_CODES = [
  "USD", "CAD", "EUR", "GBP", "AUD", "NZD", "JPY", "CNY", "INR", "MXN", "BRL", "CHF", "SEK", "NOK", "DKK", "SGD",
  "HKD", "KRW", "PKR", "AED", "ZAR",
];

export const UNIT_ABBREVIATIONS = ["lb", "oz", "kg", "g", "mg", "cm", "mm", "km", "ml", "ft", "gal", "yd", "mi"];

// Compound modifiers that need a hyphen before a noun (high-risk order) and none after it (this order is high risk).
export const COMPOUND_MODIFIER_PHRASES = [
  "high risk", "low risk", "no risk", "real time", "long term", "short term", "third party", "one time",
  "full time", "part time", "up to date", "read only", "open source", "well known", "user friendly",
  "first time", "step by step", "hands free", "self service", "time sensitive",
  "high quality", "low cost",
];

// Words that follow a phrase like "real time" when it is not a modifier ("in real time", "it is read only").
export const WORDS_THAT_END_A_MODIFIER = new Set([
  "is", "are", "was", "were", "be", "been", "and", "or", "but", "in", "on", "for", "to", "with", "by", "at", "of",
  "from", "when", "if", "so", "that", "the", "a", "an", "your", "their", "can", "will", "may", "might", "could",
  "would", "should", "must", "has", "have", "had", "does", "do", "did", "gets", "get", "makes", "make", "than",
  "as", "then", "while", "because", "not", "only", "also", "now", "here", "there", "you", "we", "they", "it", "i",
  "he", "she", "this", "someone", "anyone",
]);

export const UNITS_OF_TIME_FOR_MODIFIERS = [
  "day", "week", "month", "year", "hour", "minute", "second", "step", "star", "page",
];

// British to American spelling. Each group lists the endings that go with its stems.
const SPELLING_GROUPS: { endings: string[]; stems: [string, string][] }[] = [
  {
    endings: ["", "s", "ed", "ing", "ful", "ite", "ites", "able"],
    stems: [
      ["colour", "color"], ["favour", "favor"], ["behaviour", "behavior"], ["honour", "honor"],
      ["labour", "labor"], ["neighbour", "neighbor"], ["flavour", "flavor"], ["humour", "humor"],
      ["harbour", "harbor"],
    ],
  },
  {
    endings: ["", "s"],
    stems: [
      ["centre", "center"], ["metre", "meter"], ["litre", "liter"], ["theatre", "theater"], ["fibre", "fiber"],
      ["calibre", "caliber"], ["catalogue", "catalog"], ["programme", "program"], ["licence", "license"],
      ["defence", "defense"], ["offence", "offense"], ["grey", "gray"], ["jewellery", "jewelry"],
      ["judgement", "judgment"], ["aluminium", "aluminum"], ["enquiry", "inquiry"], ["postcode", "ZIP code"],
      ["fulfilment", "fulfillment"], ["instalment", "installment"], ["enrolment", "enrollment"],
    ],
  },
  {
    endings: ["e", "es", "ed", "ing", "er", "ers", "ation", "ations", "able"],
    stems: [
      ["organis", "organiz"], ["customis", "customiz"], ["personalis", "personaliz"], ["optimis", "optimiz"],
      ["recognis", "recogniz"], ["authoris", "authoriz"], ["initialis", "initializ"], ["summaris", "summariz"],
      ["categoris", "categoriz"], ["prioritis", "prioritiz"], ["minimis", "minimiz"], ["maximis", "maximiz"],
      ["finalis", "finaliz"], ["synchronis", "synchroniz"], ["localis", "localiz"], ["realis", "realiz"],
      ["apologis", "apologiz"], ["standardis", "standardiz"], ["normalis", "normaliz"],
    ],
  },
  {
    endings: ["", "d"],
    stems: [["analyse", "analyze"]],
  },
  {
    endings: [""],
    stems: [
      ["cancelled", "canceled"], ["cancelling", "canceling"], ["labelled", "labeled"], ["labelling", "labeling"],
      ["modelled", "modeled"], ["modelling", "modeling"], ["travelled", "traveled"], ["travelling", "traveling"],
      ["signalled", "signaled"], ["signalling", "signaling"], ["levelled", "leveled"], ["levelling", "leveling"],
      ["fulfil", "fulfill"], ["fulfils", "fulfills"], ["enrol", "enroll"], ["enrols", "enrolls"],
      ["whilst", "while"], ["amongst", "among"], ["learnt", "learned"], ["spelt", "spelled"], ["ageing", "aging"],
      ["analysing", "analyzing"], ["enquire", "inquire"], ["enquires", "inquires"], ["practise", "practice"], ["practised", "practiced"],
    ],
  },
];

export function buildBritishToAmericanSpellings(): Map<string, string> {
  const spellings = new Map<string, string>();
  for (const group of SPELLING_GROUPS) {
    for (const [british, american] of group.stems) {
      for (const ending of group.endings) spellings.set(`${british}${ending}`, `${american}${ending}`);
    }
  }
  return spellings;
}
