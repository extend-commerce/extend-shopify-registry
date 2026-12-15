import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

const REQUEST_TIMEOUT_MS = 10_000;
// Two offers at most: a third makes the buyer choose instead of add (EXT-CPY-08).
const VARIANT_SETTING_KEYS = ["first_variant", "second_variant"];
const VARIANT_ID_PREFIX = "gid://shopify/ProductVariant/";
const DEFAULT_VARIANT_TITLE = "Default Title";

// Needs the api_access capability. A node that is not a published variant comes back as null. The country makes the
// price come back in the buyer's market and currency, the one the checkout charges.
const OFFER_QUERY = `#graphql
  query OfferVariants($ids: [ID!]!, $country: CountryCode) @inContext(country: $country) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        title
        availableForSale
        image {
          url
          altText
        }
        price {
          amount
          currencyCode
        }
        product {
          title
          featuredImage {
            url
            altText
          }
        }
      }
    }
  }
`;

type Offer = {
  id: string;
  productTitle: string;
  variantTitle: string | null;
  imageUrl: string | null;
  imageAlt: string;
  amount: number;
  currencyCode: string;
};
type LoadState = { status: "loading" } | { status: "failed" } | { status: "ready"; offers: Offer[] };
type AddStatus = "adding" | "added" | "failed" | "unfinished";

export default async () => {
  render(<Extension />, document.body);
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readImage(value: unknown): { url: string; altText: string } | null {
  if (!isRecord(value) || typeof value.url !== "string") return null;
  return { url: value.url, altText: typeof value.altText === "string" ? value.altText : "" };
}

function readOffer(node: unknown): Offer | null {
  if (!isRecord(node) || typeof node.id !== "string" || node.availableForSale !== true) return null;
  const { price, product } = node;
  if (!isRecord(price) || !isRecord(product)) return null;
  const amount = Number(price.amount);
  if (!Number.isFinite(amount) || typeof price.currencyCode !== "string" || typeof product.title !== "string") return null;
  const image = readImage(node.image) ?? readImage(product.featuredImage);
  const variantTitle = typeof node.title === "string" && node.title !== DEFAULT_VARIANT_TITLE ? node.title : null;
  return {
    id: node.id,
    productTitle: product.title,
    variantTitle,
    imageUrl: image?.url ?? null,
    imageAlt: image?.altText || product.title,
    amount,
    currencyCode: price.currencyCode,
  };
}

// The query answers in the order of the ids, so the merchant's first choice stays first. A sold-out variant is left out.
function readOffers(data: unknown): Offer[] {
  if (!isRecord(data) || !Array.isArray(data.nodes)) return [];
  return data.nodes.flatMap((node) => readOffer(node) ?? []);
}

function readVariantIds(settings: Record<string, string | number | boolean | undefined>): string[] {
  const ids = VARIANT_SETTING_KEYS.map((key) => settings[key]).filter(
    (value): value is string => typeof value === "string" && value.startsWith(VARIANT_ID_PREFIX),
  );
  return [...new Set(ids)];
}

function withTimeout<Answer>(request: Promise<Answer>): Promise<Answer> {
  return Promise.race([
    request,
    new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error("timeout")), REQUEST_TIMEOUT_MS)),
  ]);
}

async function loadOffers(variantIds: string[]): Promise<Offer[]> {
  const country = shopify.localization.country.value?.isoCode;
  const { data, errors } = await withTimeout(shopify.query<unknown>(OFFER_QUERY, { variables: { ids: variantIds, country } }));
  if (errors && errors.length > 0) throw new Error("The Storefront API refused the offer query");
  return readOffers(data);
}

function Extension() {
  const { i18n } = shopify;
  const variantIds = readVariantIds(shopify.settings.value);
  const variantKey = variantIds.join(",");
  const [load, setLoad] = useState<LoadState>(variantIds.length === 0 ? { status: "ready", offers: [] } : { status: "loading" });
  const [addStatuses, setAddStatuses] = useState<Record<string, AddStatus>>({});
  const addingIds = useRef(new Set<string>());

  // Loads again only when the merchant picks other variants. A late answer for earlier variants is dropped.
  useEffect(() => {
    if (variantIds.length === 0) {
      setLoad({ status: "ready", offers: [] });
      return;
    }
    let isCurrent = true;
    setLoad({ status: "loading" });
    loadOffers(variantIds).then(
      (offers) => {
        if (isCurrent) setLoad({ status: "ready", offers });
      },
      () => {
        if (isCurrent) setLoad({ status: "failed" });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [variantKey]);

  function setAddStatus(offerId: string, status: AddStatus) {
    setAddStatuses((previous) => ({ ...previous, [offerId]: status }));
  }

  // A second press while the first add runs would add the product twice, so it is ignored. The timeout ends the wait
  // without cancelling the write, and a late answer never reaches this code again, so it cannot replace a newer status.
  async function addOffer(offer: Offer) {
    if (addingIds.current.has(offer.id)) return;
    addingIds.current.add(offer.id);
    setAddStatus(offer.id, "adding");
    try {
      const result = await withTimeout(shopify.applyCartLinesChange({ type: "addCartLine", merchandiseId: offer.id, quantity: 1 }));
      setAddStatus(offer.id, result.type === "error" ? "failed" : "added");
    } catch {
      setAddStatus(offer.id, "unfinished");
    } finally {
      addingIds.current.delete(offer.id);
    }
  }

  // The instruction says whether the buyer can add lines here. It can say yes and the change still fail, for example in Apple Pay.
  if (!shopify.instructions.value.lines.canAddCartLine) return null;
  // The offer is optional, so a failed load leaves the checkout as it was.
  if (load.status === "failed") return null;
  if (load.status === "loading") return <OfferSkeleton count={variantIds.length} />;

  const idsInCart = new Set(shopify.lines.value.map((line) => line.merchandise.id));
  const visibleOffers = load.offers.filter((offer) => !idsInCart.has(offer.id));
  if (visibleOffers.length === 0) return null;

  const heading = shopify.settings.value.heading;
  return (
    <s-stack gap="large-200">
      <s-divider />
      <s-stack gap="base">
        <s-heading>{typeof heading === "string" && heading !== "" ? heading : i18n.translate("heading")}</s-heading>
        {visibleOffers.map((offer) => (
          <OfferRow key={offer.id} offer={offer} status={addStatuses[offer.id]} onAdd={() => addOffer(offer)} />
        ))}
      </s-stack>
    </s-stack>
  );
}

function OfferRow({ offer, status, onAdd }: { offer: Offer; status: AddStatus | undefined; onAdd: () => void }) {
  const { i18n } = shopify;
  const price = i18n.formatCurrency(offer.amount, { currency: offer.currencyCode });
  const detail =
    offer.variantTitle === null
      ? i18n.translate("price_only", { price })
      : i18n.translate("variant_and_price", { variant: offer.variantTitle, price });
  return (
    <s-stack gap="small-200">
      <s-grid gridTemplateColumns="auto minmax(0, 1fr) auto" gap="base" alignItems="center">
        <s-product-thumbnail src={offer.imageUrl ?? undefined} alt={offer.imageAlt} size="base" />
        <s-stack gap="none">
          <s-text>{offer.productTitle}</s-text>
          <s-text color="subdued">{detail}</s-text>
        </s-stack>
        <s-button
          variant="secondary"
          loading={status === "adding"}
          accessibilityLabel={i18n.translate("add_offer_label", { product: offer.productTitle })}
          onClick={onAdd}
        >
          {i18n.translate("add_offer")}
        </s-button>
      </s-grid>
      {status === "failed" ? <s-banner tone="critical">{i18n.translate("add_failed", { product: offer.productTitle })}</s-banner> : null}
      {status === "unfinished" ? <s-banner tone="warning">{i18n.translate("add_unfinished", { product: offer.productTitle })}</s-banner> : null}
    </s-stack>
  );
}

// The same rows as the loaded offer, so nothing jumps when the products arrive (EXT-FDB-09).
function OfferSkeleton({ count }: { count: number }) {
  return (
    <s-stack gap="large-200">
      <s-divider />
      <s-stack gap="base">
        <s-skeleton-paragraph />
        {Array.from({ length: count }, (_unused, index) => (
          <s-grid key={index} gridTemplateColumns="auto minmax(0, 1fr)" gap="base" alignItems="center">
            <s-product-thumbnail alt="" size="base" />
            <s-skeleton-paragraph />
          </s-grid>
        ))}
      </s-stack>
    </s-stack>
  );
}
