import translations from "@/registry/extend-shopify/pos/pos-detail-block/locales/en.default.json";

import type { GraphqlFixture } from "../apis/fetch-stand-in";
import type { PosScenario } from "./pos-scenario";

const CUSTOMER_ID = 7_340_102_231;
const NEVER_ANSWERS_MS = 600_000;
const LONG_DISPLAY_NAME = "Alexandria Montgomery-Featherstonehaugh de la Cruz-Villanueva";
const LONG_TIER = "Platinum Plus Founding Circle Member";
const BELOW_MINIMUM_POINTS = 120;

function createBalance(displayName: string, points: number, tier: string | null): GraphqlFixture {
  return {
    data: {
      customer: {
        displayName,
        points: { value: String(points), compareDigest: `digest-${points}` },
        tier: tier === null ? null : { value: tier },
      },
    },
  };
}

function createRedeemed(points: number): GraphqlFixture {
  return { data: { metafieldsSet: { metafields: [{ value: String(points), compareDigest: `digest-${points}` }], userErrors: [] } } };
}

// What Shopify answers when the balance moved on another device since the block read it.
const STALE_BALANCE: GraphqlFixture = {
  data: {
    metafieldsSet: {
      metafields: [],
      userErrors: [{ field: ["metafields", "0", "compareDigest"], message: "The metafield has been updated since it was read.", code: "STALE_OBJECT" }],
    },
  },
};

const NO_LOYALTY_RECORD: GraphqlFixture = { data: { customer: { displayName: "Jordan Rivera", points: null, tier: null } } };

const ACCESS_DENIED: GraphqlFixture = { errors: [{ message: "Access denied for customer field. Required access: read_customers access scope." }] };

// The longest wording a translator could ship, so the gallery shows how the block cuts off and wraps.
const LONG_TRANSLATIONS = {
  ...translations,
  block_heading: "Loyalty program status for this customer",
  redeem_action: "Redeem points for a reward",
  tier_label: "Membership tier",
  empty: "{{name}} hasn’t joined the loyalty program, so there is no tier and no points balance to show",
  confirm_heading: "Redeem {{amount}} for a reward",
};

export const POS_DETAIL_BLOCK_SCENARIO: PosScenario = {
  name: "pos-detail-block",
  targets: [{ target: "pos.customer-details.block.render", module: "Block" }],
  base: { connectivity: "Connected", cart: {}, catalogue: {}, context: { customer: { id: CUSTOMER_ID } }, translations, session: {} },
  graphql: {
    LoyaltyBalance: createBalance("Jordan Rivera", 1280, "Gold"),
    RedeemLoyaltyPoints: createRedeemed(780),
  },
  states: [
    { key: "data", label: "Data", overrides: {} },
    { key: "below-minimum", label: "Below the minimum", overrides: { graphql: { LoyaltyBalance: createBalance("Jordan Rivera", BELOW_MINIMUM_POINTS, "Silver") } } },
    { key: "loading", label: "Loading", overrides: { fetch: { delayMs: NEVER_ANSWERS_MS } } },
    { key: "empty", label: "Empty", overrides: { graphql: { LoyaltyBalance: NO_LOYALTY_RECORD } } },
    { key: "error", label: "Error", overrides: { graphql: { LoyaltyBalance: ACCESS_DENIED } } },
    { key: "redeem-refused", label: "Redeem refused", overrides: { graphql: { RedeemLoyaltyPoints: STALE_BALANCE } } },
    {
      key: "worst-case",
      label: "Worst case",
      overrides: {
        graphql: { LoyaltyBalance: createBalance(LONG_DISPLAY_NAME, 123_456_789, LONG_TIER), RedeemLoyaltyPoints: createRedeemed(123_456_289) },
        translations: LONG_TRANSLATIONS,
      },
    },
  ],
};
