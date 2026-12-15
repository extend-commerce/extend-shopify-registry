import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

// Replace with your app's own URL. It needs network_access, and it must answer with Access-Control-Allow-Origin: *.
const APP_SERVER_URL = "https://app.example.com";
const REQUEST_TIMEOUT_MS = 10_000;
const SKELETON_ROW_COUNT = 3;

// Needs api_access. Reads only what the unauthenticated Storefront scopes allow.
const PRODUCTS_QUERY = `#graphql
  query SavedProducts($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Product {
        id
        title
        availableForSale
        featuredImage {
          url
          altText
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
      }
    }
  }
`;

type Product = {
  title: string;
  isAvailable: boolean;
  imageUrl: string | undefined;
  imageAlt: string;
  amount: number;
  currencyCode: string;
};
/**
 * `savedTitle` is the title the app stored when the customer saved the product. `product` is undefined when the shop
 * no longer sells it: the Storefront API answers null for that id, and the row keeps the saved title.
 */
type SavedItem = { id: string; productId: string; savedTitle: string; product: Product | undefined };
type LoadStatus = "loading" | "failed" | "done";
type RemovalFailure = { id: string; title: string };

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const [items, setItems] = useState<SavedItem[] | undefined>(undefined);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [removingIds, setRemovingIds] = useState<string[]>([]);
  const [failure, setFailure] = useState<RemovalFailure | undefined>(undefined);
  // Only the newest load may write to the page, so a slow older answer never replaces a newer list.
  const latestLoadId = useRef(0);
  // An item the server confirmed gone stays gone, even if a load that started before the removal brings it back.
  const removedIds = useRef(new Set<string>());

  async function load() {
    latestLoadId.current += 1;
    const loadId = latestLoadId.current;
    setLoadStatus("loading");
    try {
      const loaded = await loadSavedItems();
      if (loadId !== latestLoadId.current) return;
      setItems(loaded.filter((item) => !removedIds.current.has(item.id)));
      setLoadStatus("done");
    } catch {
      if (loadId === latestLoadId.current) setLoadStatus("failed");
    }
  }

  useEffect(() => {
    void load();
    return () => {
      latestLoadId.current += 1;
    };
  }, []);

  async function remove(item: SavedItem) {
    const title = describeTitle(item);
    setFailure((current) => (current?.id === item.id ? undefined : current));
    setRemovingIds((ids) => [...ids, item.id]);
    try {
      await removeSavedItem(item.id);
      removedIds.current.add(item.id);
      setItems((current) => current?.filter((candidate) => candidate.id !== item.id));
      shopify.toast.show(i18n.translate("toast_removed", { title }));
    } catch {
      // The request may have reached the server before it failed, so the list is loaded again to show what is saved now.
      setFailure({ id: item.id, title });
      void load();
    } finally {
      setRemovingIds((ids) => ids.filter((id) => id !== item.id));
    }
  }

  return (
    <s-page
      heading={i18n.translate("page_heading")}
      subheading={items === undefined || items.length === 0 ? undefined : i18n.translate("saved_count", { count: items.length })}
    >
      {failure ? (
        <s-banner tone="critical" heading={i18n.translate("remove_failed_heading", { title: failure.title })}>
          <s-paragraph>{i18n.translate("remove_failed_body")}</s-paragraph>
        </s-banner>
      ) : null}
      {items === undefined && loadStatus === "loading" ? <LoadingRows /> : null}
      {items === undefined && loadStatus === "failed" ? <LoadError onRetry={load} /> : null}
      {items !== undefined && loadStatus === "failed" ? <StaleList onRetry={load} /> : null}
      {items?.length === 0 ? <EmptyList /> : null}
      {items?.length ? <SavedList items={items} removingIds={removingIds} onRemove={remove} /> : null}
    </s-page>
  );
}

function LoadingRows() {
  return (
    <s-section accessibilityLabel={shopify.i18n.translate("loading")}>
      <s-stack gap="base">
        {Array.from({ length: SKELETON_ROW_COUNT }, (_row, index) => (
          <s-skeleton-paragraph key={index} />
        ))}
      </s-stack>
    </s-section>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { i18n } = shopify;
  return (
    <s-banner tone="critical" heading={i18n.translate("load_error_heading")}>
      <s-stack gap="small-200">
        <s-paragraph>{i18n.translate("load_error_body")}</s-paragraph>
        <s-button onClick={onRetry}>{i18n.translate("try_again")}</s-button>
      </s-stack>
    </s-banner>
  );
}

function StaleList({ onRetry }: { onRetry: () => void }) {
  const { i18n } = shopify;
  return (
    <s-banner tone="warning" heading={i18n.translate("stale_heading")}>
      <s-stack gap="small-200">
        <s-paragraph>{i18n.translate("stale_body")}</s-paragraph>
        <s-button onClick={onRetry}>{i18n.translate("try_again")}</s-button>
      </s-stack>
    </s-banner>
  );
}

function EmptyList() {
  const { i18n } = shopify;
  const browseUrl = readBrowseUrl();
  return (
    <s-section heading={i18n.translate("empty_heading")}>
      <s-stack gap="small-200">
        <s-paragraph color="subdued">{i18n.translate("empty_body")}</s-paragraph>
        {browseUrl === undefined ? null : <s-link href={browseUrl}>{i18n.translate("browse_link")}</s-link>}
      </s-stack>
    </s-section>
  );
}

function SavedList({ items, removingIds, onRemove }: { items: SavedItem[]; removingIds: string[]; onRemove: (item: SavedItem) => void }) {
  return (
    <s-section accessibilityLabel={shopify.i18n.translate("page_heading")}>
      <s-stack gap="base">
        {items.map((item, index) => (
          <s-stack key={item.id} gap="base">
            {index > 0 ? <s-divider /> : null}
            <SavedRow item={item} isRemoving={removingIds.includes(item.id)} onRemove={() => onRemove(item)} />
          </s-stack>
        ))}
      </s-stack>
    </s-section>
  );
}

function SavedRow({ item, isRemoving, onRemove }: { item: SavedItem; isRemoving: boolean; onRemove: () => void }) {
  const { i18n } = shopify;
  const { product } = item;
  return (
    <s-grid gridTemplateColumns="1fr auto" gap="base" alignItems="center">
      <s-grid gridTemplateColumns={product?.imageUrl === undefined ? "1fr" : "auto 1fr"} gap="base" alignItems="center">
        {product?.imageUrl === undefined ? null : <s-product-thumbnail src={product.imageUrl} alt={product.imageAlt} size="small" />}
        <s-stack gap="small-300">
          <s-text type="strong">{describeTitle(item)}</s-text>
          {product === undefined ? (
            <s-text color="subdued">{i18n.translate("no_longer_sold")}</s-text>
          ) : (
            <s-text color="subdued">{i18n.formatCurrency(product.amount, { currency: product.currencyCode })}</s-text>
          )}
          {product !== undefined && !product.isAvailable ? <s-badge tone="neutral">{i18n.translate("sold_out")}</s-badge> : null}
        </s-stack>
      </s-grid>
      <s-button
        variant="secondary"
        loading={isRemoving}
        accessibilityLabel={i18n.translate("remove_label", { title: describeTitle(item) })}
        onClick={onRemove}
      >
        {i18n.translate("remove_button")}
      </s-button>
    </s-grid>
  );
}

function describeTitle(item: SavedItem): string {
  return item.product?.title ?? item.savedTitle;
}

function readBrowseUrl(): string | undefined {
  const browseUrl = shopify.settings.value.browse_url;
  return typeof browseUrl === "string" && browseUrl !== "" ? browseUrl : undefined;
}

async function loadSavedItems(): Promise<SavedItem[]> {
  const saved = parseSavedItems(await requestAppServer("GET", "/wishlist"));
  if (saved.length === 0) return [];
  const products = await loadProducts(saved.map((item) => item.productId));
  return saved.map((item) => ({ ...item, product: products.get(item.productId) }));
}

async function removeSavedItem(itemId: string): Promise<void> {
  await requestAppServer("POST", "/wishlist/remove", { itemId });
}

async function loadProducts(productIds: string[]): Promise<Map<string, Product>> {
  const answer = await withTimeout(shopify.query<unknown>(PRODUCTS_QUERY, { variables: { ids: productIds } }));
  if (answer.errors !== undefined && answer.errors.length > 0) throw new Error("The product lookup answered with errors");
  const nodes = isRecord(answer.data) && Array.isArray(answer.data.nodes) ? answer.data.nodes : [];
  const products = new Map<string, Product>();
  for (const node of nodes) {
    const entry = parseProduct(node);
    if (entry !== undefined) products.set(entry.id, entry.product);
  }
  return products;
}

// The session token proves who the customer is. The server reads the customer from it and never from the request.
async function requestAppServer(method: "GET" | "POST", path: string, body?: Record<string, unknown>): Promise<unknown> {
  return withTimeout(sendAppServerRequest(method, path, body));
}

async function sendAppServerRequest(method: "GET" | "POST", path: string, body: Record<string, unknown> | undefined): Promise<unknown> {
  const token = await shopify.sessionToken.get();
  const response = await fetch(`${APP_SERVER_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`The app server answered with status ${response.status}`);
  return response.json();
}

// A request that hangs would leave the customer on the loading rows, so give up after REQUEST_TIMEOUT_MS.
// The request itself cannot be cancelled and may still finish, which is why a failed removal loads the list again.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The request timed out")), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function parseSavedItems(body: unknown): Omit<SavedItem, "product">[] {
  if (!isRecord(body) || !Array.isArray(body.items)) throw new Error("The answer has no items");
  return body.items.map((entry) => {
    if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.productId !== "string" || typeof entry.title !== "string") {
      throw new Error("A saved item has no id, product id or title");
    }
    return { id: entry.id, productId: entry.productId, savedTitle: entry.title };
  });
}

function parseProduct(node: unknown): { id: string; product: Product } | undefined {
  if (!isRecord(node) || typeof node.id !== "string" || typeof node.title !== "string") return undefined;
  const price = isRecord(node.priceRange) && isRecord(node.priceRange.minVariantPrice) ? node.priceRange.minVariantPrice : undefined;
  if (price === undefined || typeof price.amount !== "string" || typeof price.currencyCode !== "string") return undefined;
  const image = isRecord(node.featuredImage) ? node.featuredImage : undefined;
  return {
    id: node.id,
    product: {
      title: node.title,
      isAvailable: node.availableForSale === true,
      imageUrl: typeof image?.url === "string" ? image.url : undefined,
      imageAlt: typeof image?.altText === "string" ? image.altText : node.title,
      amount: Number(price.amount),
      currencyCode: price.currencyCode,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
