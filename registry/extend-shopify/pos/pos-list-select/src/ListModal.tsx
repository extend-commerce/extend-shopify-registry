import "@shopify/ui-extensions/preact";
import { posListTemplate } from "@shopify/ui-extensions/point-of-sale";
import { render } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";

const DIRECT_API_URL = "shopify:admin/api/graphql.json";
const REQUEST_TIMEOUT_MS = 10_000;
const SEARCH_DEBOUNCE_MS = 300;
const PRODUCT_PAGE_SIZE = 50;
const VARIANT_PAGE_SIZE = 50;
const SECOND_SCREEN_URL = "selected-product";
const RETRY_ROW_ID = "load-more-retry";
// Products POS can sell: active, and published to the Point of Sale channel.
const SELLABLE_PRODUCTS_FILTER = "status:active published_status:pos-published";
const SEARCH_CONNECTIVES = ["AND", "OR", "NOT"];
const NO_CURSOR = null;

// Direct API access needs the read_products access scope in the app's TOML file.
const FIND_PRODUCTS_QUERY = `#graphql
  query FindProducts($first: Int!, $after: String, $query: String!) {
    products(first: $first, after: $after, query: $query, sortKey: TITLE) {
      nodes {
        id
        title
        variantsCount {
          count
        }
        priceRangeV2 {
          minVariantPrice {
            amount
            currencyCode
          }
          maxVariantPrice {
            amount
            currencyCode
          }
        }
        featuredMedia {
          preview {
            image {
              url(transform: { maxWidth: 96, maxHeight: 96 })
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

const PRODUCT_VARIANTS_QUERY = `#graphql
  query ProductVariants($id: ID!, $first: Int!, $after: String) {
    shop {
      currencyCode
    }
    product(id: $id) {
      variants(first: $first, after: $after) {
        nodes {
          id
          title
          price
          sku
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

// Define the row templates once, outside the component, so they compile once. A template is static: every word on
// screen comes from a field of the row, and the field is filled from the locale file.
const ROW_TEMPLATES = posListTemplate`
  <s-pos-list-item templateId="product">
    <s-stack direction="inline" inlineSize="100%" gap="base" alignItems="center" justifyContent="space-between">
      <s-stack direction="inline" inlineSize="80%" gap="base" alignItems="center">
        {{#if imageUrl}}<s-box inlineSize="48px" blockSize="48px"><s-image bind:src="imageUrl" objectFit="cover" /></s-box>{{/if}}
        <s-stack gap="small-200" inlineSize="70%">
          <s-text type="strong">{{title}}</s-text>
          <s-text color="subdued">{{subtitle}}</s-text>
        </s-stack>
      </s-stack>
      <s-icon type="chevron-right" />
    </s-stack>
  </s-pos-list-item>

  <s-pos-list-item templateId="variant">
    <s-stack direction="inline" inlineSize="100%" gap="base" alignItems="center" justifyContent="space-between">
      <s-stack gap="small-200" inlineSize="55%">
        <s-text type="strong">{{title}}</s-text>
        {{#if subtitle}}<s-text color="subdued">{{subtitle}}</s-text>{{/if}}
      </s-stack>
      <s-stack direction="inline" gap="base" alignItems="center">
        <s-text>{{price}}</s-text>
        {{#if isSelected}}<s-badge tone="info">{{selectedLabel}}</s-badge>{{/if}}
      </s-stack>
    </s-stack>
  </s-pos-list-item>

  <s-pos-list-item templateId="retry">
    <s-stack gap="small-200">
      <s-stack direction="inline" gap="small-200" alignItems="center">
        <s-icon type="alert-circle" />
        <s-text type="strong">{{title}}</s-text>
      </s-stack>
      <s-text color="subdued">{{subtitle}}</s-text>
    </s-stack>
  </s-pos-list-item>
`;

type SelectedProduct = { id: string; title: string; imageUrl: string | null };
type ProductRow = { id: string; templateFor: "product"; title: string; subtitle: string; imageUrl: string | null };
type VariantRow = { id: string; templateFor: "variant"; title: string; subtitle: string; price: string };
type RetryRow = { id: typeof RETRY_ROW_ID; templateFor: "retry"; title: string; subtitle: string };
type Page<Row> = { rows: Row[]; endCursor: string | null; hasNextPage: boolean };
type MoreState = { status: "idle" } | { status: "loading" } | { status: "failed"; reason: string };
type PagedState<Row> =
  | { status: "loading" }
  | { status: "failed"; reason: string }
  | { status: "ready"; rows: Row[]; endCursor: string | null; hasNextPage: boolean; more: MoreState };

// Its message is safe to show staff. Any other error is a broken connection or an unexpected answer.
class AdminRequestError extends Error {}

// Each screen runs in its own sandbox, so the entry reads which screen it is once, when POS starts it.
export default async () => {
  render(renderScreen(navigation.currentEntry), document.body);
};

function renderScreen(entry: typeof navigation.currentEntry) {
  if (entry.url?.includes(SECOND_SCREEN_URL) !== true) return <ProductListScreen />;
  const product = readSelectedProduct(entry.getState());
  return product === null ? <UnreadableProductScreen /> : <ProductScreen product={product} />;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readPath(value: unknown, ...keys: string[]): unknown {
  return keys.reduce<unknown>((current, key) => (isRecord(current) ? current[key] : undefined), value);
}

function readSelectedProduct(state: unknown): SelectedProduct | null {
  const id = readPath(state, "id");
  const title = readPath(state, "title");
  const imageUrl = readPath(state, "imageUrl");
  if (typeof id !== "string" || typeof title !== "string") return null;
  return { id, title, imageUrl: typeof imageUrl === "string" ? imageUrl : null };
}

// Staff type free text. Escape it so none of it reads as Shopify search syntax: a colon would turn a word into a
// field filter, and AND, OR and NOT would join terms. The last word gets a * so the list follows the typing.
function escapeSearchWord(word: string): string {
  return word.replace(/[\\:()"*]/g, "\\$&").replace(/^['-]/, "\\$&");
}

function toProductQuery(searchText: string): string {
  const words = searchText.split(/\s+/).filter((word) => word !== "");
  const terms = words.map((word, index) => {
    if (SEARCH_CONNECTIVES.includes(word)) return `"${word}"`;
    return index === words.length - 1 ? `${escapeSearchWord(word)}*` : escapeSearchWord(word);
  });
  return [SELLABLE_PRODUCTS_FILTER, ...terms].join(" ");
}

// GraphQL reports a failed request in `errors`. Each entry carries a message.
function joinMessages(entries: unknown): string | null {
  if (!Array.isArray(entries) || entries.length === 0) return null;
  const messages = entries.map((entry) => readPath(entry, "message")).filter((message): message is string => typeof message === "string");
  return messages.join(" ") || shopify.i18n.translate("reason_unexpected");
}

// A request that hangs would leave staff on a spinner, so give up after REQUEST_TIMEOUT_MS.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new AdminRequestError(shopify.i18n.translate("reason_timeout"))), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function sendToAdmin(query: string, variables: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(DIRECT_API_URL, { method: "POST", body: JSON.stringify({ query, variables }) });
  // A proxy or an outage can answer with a page that is not JSON, and the status still says what went wrong.
  const payload: unknown = await response.json().catch((): undefined => undefined);
  const errorMessages = joinMessages(readPath(payload, "errors"));
  if (errorMessages !== null) throw new AdminRequestError(errorMessages);
  if (!response.ok) throw new AdminRequestError(shopify.i18n.translate("reason_server"));
  if (payload === undefined) throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  return readPath(payload, "data");
}

function requestAdmin(query: string, variables: Record<string, unknown>): Promise<unknown> {
  return withTimeout(sendToAdmin(query, variables));
}

function describeFailure(error: unknown): string {
  const { i18n } = shopify;
  if (error instanceof AdminRequestError) return error.message;
  // fetch rejects with a TypeError when the request never reached Shopify.
  return i18n.translate(error instanceof TypeError ? "reason_connection" : "reason_unexpected");
}

function readConnection(connection: unknown): { nodes: unknown[]; endCursor: string | null; hasNextPage: boolean } {
  const nodes = readPath(connection, "nodes");
  const hasNextPage = readPath(connection, "pageInfo", "hasNextPage");
  const endCursor = readPath(connection, "pageInfo", "endCursor");
  if (!Array.isArray(nodes) || typeof hasNextPage !== "boolean") throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  const cursor = typeof endCursor === "string" ? endCursor : null;
  // Without a cursor there is no next page to ask for, whatever hasNextPage says.
  return { nodes, endCursor: cursor, hasNextPage: hasNextPage && cursor !== null };
}

// The Admin API answers in the shop's currency. The session's currency belongs to the POS location and can differ, so
// the currency always comes from the answer.
function formatPrice(amount: unknown, currency: unknown): string {
  const value = Number(amount);
  if (typeof amount !== "string" || !Number.isFinite(value) || typeof currency !== "string") throw new AdminRequestError(shopify.i18n.translate("reason_unexpected"));
  return shopify.i18n.formatCurrency(value, { currency });
}

function formatMoney(money: unknown): string {
  return formatPrice(readPath(money, "amount"), readPath(money, "currencyCode"));
}

function describePriceRange(node: unknown): string {
  const { i18n } = shopify;
  const lowest = formatMoney(readPath(node, "priceRangeV2", "minVariantPrice"));
  const highest = formatMoney(readPath(node, "priceRangeV2", "maxVariantPrice"));
  return lowest === highest ? lowest : i18n.translate("price_range", { lowest, highest });
}

function toProductRow(node: unknown): ProductRow {
  const { i18n } = shopify;
  const id = readPath(node, "id");
  const title = readPath(node, "title");
  const variantCount = readPath(node, "variantsCount", "count");
  const imageUrl = readPath(node, "featuredMedia", "preview", "image", "url");
  if (typeof id !== "string" || typeof title !== "string" || typeof variantCount !== "number") throw new AdminRequestError(i18n.translate("reason_unexpected"));
  const variants = i18n.translate("variants_count", { count: variantCount });
  return {
    id,
    templateFor: "product",
    title,
    subtitle: i18n.translate("product_subtitle", { variants, price: describePriceRange(node) }),
    imageUrl: typeof imageUrl === "string" ? imageUrl : null,
  };
}

function toVariantRow(node: unknown, shopCurrency: unknown): VariantRow {
  const { i18n } = shopify;
  const id = readPath(node, "id");
  const title = readPath(node, "title");
  const sku = readPath(node, "sku");
  if (typeof id !== "string" || typeof title !== "string") throw new AdminRequestError(i18n.translate("reason_unexpected"));
  return {
    id,
    templateFor: "variant",
    title,
    subtitle: typeof sku === "string" && sku !== "" ? i18n.translate("variant_sku", { sku }) : "",
    price: formatPrice(readPath(node, "price"), shopCurrency),
  };
}

async function loadProductsPage(searchText: string, after: string | null): Promise<Page<ProductRow>> {
  const data = await requestAdmin(FIND_PRODUCTS_QUERY, { first: PRODUCT_PAGE_SIZE, after, query: toProductQuery(searchText) });
  const { nodes, endCursor, hasNextPage } = readConnection(readPath(data, "products"));
  return { rows: nodes.map(toProductRow), endCursor, hasNextPage };
}

async function loadVariantsPage(productId: string, after: string | null): Promise<Page<VariantRow>> {
  const data = await requestAdmin(PRODUCT_VARIANTS_QUERY, { id: productId, first: VARIANT_PAGE_SIZE, after });
  const product = readPath(data, "product");
  if (product === null) throw new AdminRequestError(shopify.i18n.translate("reason_no_product"));
  const { nodes, endCursor, hasNextPage } = readConnection(readPath(product, "variants"));
  const shopCurrency = readPath(data, "shop", "currencyCode");
  return { rows: nodes.map((node) => toVariantRow(node, shopCurrency)), endCursor, hasNextPage };
}

// The page can repeat a row that moved while staff scrolled. A repeated id may not render, so keep the first.
function appendNewRows<Row extends { id: string }>(rows: Row[], incoming: Row[]): Row[] {
  const knownIds = new Set(rows.map((row) => row.id));
  return [...rows, ...incoming.filter((row) => !knownIds.has(row.id))];
}

function useIsConnected(): boolean {
  const [isConnected, setIsConnected] = useState(shopify.connectivity.current.value.internetConnected === "Connected");
  useEffect(() => shopify.connectivity.current.subscribe((state) => setIsConnected(state.internetConnected === "Connected")), []);
  return isConnected;
}

// An empty text clears at once. Other text waits until staff pause typing.
function useDebouncedText(text: string): string {
  const [debouncedText, setDebouncedText] = useState(text);
  useEffect(() => {
    if (text === "") {
      setDebouncedText("");
      return undefined;
    }
    const timer = setTimeout(() => setDebouncedText(text), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return debouncedText;
}

// Loads page after page of one list. `scope` names what the list shows, so a new scope starts again from the first page.
// An answer for an older scope, or for a screen that is gone, is dropped.
function usePagedRows<Row extends { id: string }>(scope: string, isConnected: boolean, loadPage: (after: string | null) => Promise<Page<Row>>) {
  const [state, setState] = useState<PagedState<Row>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);
  const isLoadingMore = useRef(false);
  const latest = useRef({ state, loadPage });
  latest.current = { state, loadPage };

  useEffect(() => {
    generation.current += 1;
    const requestGeneration = generation.current;
    isLoadingMore.current = false;
    setState({ status: "loading" });
    latest.current.loadPage(NO_CURSOR).then(
      (page) => {
        if (generation.current === requestGeneration) setState({ status: "ready", ...page, more: { status: "idle" } });
      },
      (error: unknown) => {
        if (generation.current === requestGeneration) setState({ status: "failed", reason: describeFailure(error) });
      },
    );
    return () => {
      generation.current += 1;
    };
  }, [scope, attempt]);

  // A list that failed to load tries again when the connection returns.
  useEffect(() => {
    if (isConnected && latest.current.state.status === "failed") setAttempt((count) => count + 1);
  }, [isConnected]);

  // Scrolling to the end does not try a failed page again: staff tap the retry row when they are ready.
  async function loadMore() {
    const { state: current } = latest.current;
    if (current.status === "ready" && current.more.status === "failed") return;
    await loadNextPage();
  }

  async function loadNextPage() {
    const { state: current, loadPage } = latest.current;
    if (current.status !== "ready" || !current.hasNextPage || isLoadingMore.current) return;
    const requestGeneration = generation.current;
    isLoadingMore.current = true;
    setState({ ...current, more: { status: "loading" } });
    try {
      const page = await loadPage(current.endCursor);
      if (generation.current !== requestGeneration) return;
      setState((previous) => (previous.status === "ready" ? { ...previous, rows: appendNewRows(previous.rows, page.rows), endCursor: page.endCursor, hasNextPage: page.hasNextPage, more: { status: "idle" } } : previous));
    } catch (error) {
      if (generation.current !== requestGeneration) return;
      setState((previous) => (previous.status === "ready" ? { ...previous, more: { status: "failed", reason: describeFailure(error) } } : previous));
    } finally {
      // A new search has already cleared the flag, and may be loading its own next page by now.
      if (generation.current === requestGeneration) isLoadingMore.current = false;
    }
  }

  return { state, loadMore, retryLoadMore: loadNextPage, retry: () => setAttempt((count) => count + 1) };
}

function LoadingView({ text }: { text: string }) {
  return (
    <s-stack gap="base" alignItems="center">
      <s-spinner accessibilityLabel={text} />
      <s-text>{text}</s-text>
    </s-stack>
  );
}

function OfflineView({ body }: { body: string }) {
  return (
    <s-empty-state heading={shopify.i18n.translate("offline_heading")} subheading={body}>
      <s-icon slot="graphic" type="info" />
    </s-empty-state>
  );
}

function LoadFailedView({ heading, reason, onRetry }: { heading: string; reason: string; onRetry: () => void }) {
  const { i18n } = shopify;
  return (
    <s-empty-state heading={heading} subheading={i18n.translate("load_failed_body", { reason })}>
      <s-icon slot="graphic" type="alert-circle" />
      <s-button slot="primary-action" onClick={onRetry}>
        {i18n.translate("retry_button")}
      </s-button>
    </s-empty-state>
  );
}

function OfflineBanner() {
  const { i18n } = shopify;
  return (
    <s-banner tone="warning" heading={i18n.translate("offline_banner_heading")}>
      {i18n.translate("offline_banner_body")}
    </s-banner>
  );
}

function toRetryRow(heading: string, reason: string): RetryRow {
  return { id: RETRY_ROW_ID, templateFor: "retry", title: heading, subtitle: shopify.i18n.translate("load_more_failed_body", { reason }) };
}

function ProductListStatus({ products, searchText, isConnected, onRetry }: { products: PagedState<ProductRow>; searchText: string; isConnected: boolean; onRetry: () => void }) {
  const { i18n } = shopify;
  const isEmpty = products.status === "ready" && products.rows.length === 0;
  if (!isConnected && (products.status !== "ready" || isEmpty)) return <OfflineView body={i18n.translate("offline_body")} />;
  if (products.status === "loading") return <LoadingView text={i18n.translate("loading_text")} />;
  if (products.status === "failed") return <LoadFailedView heading={i18n.translate("load_failed_heading")} reason={products.reason} onRetry={onRetry} />;
  if (isEmpty && searchText !== "") {
    return (
      <s-empty-state heading={i18n.translate("no_matches_heading")} subheading={i18n.translate("no_matches_body", { search: searchText })}>
        <s-icon slot="graphic" type="search" />
      </s-empty-state>
    );
  }
  if (isEmpty) {
    return (
      <s-empty-state heading={i18n.translate("empty_heading")} subheading={i18n.translate("empty_body")}>
        <s-icon slot="graphic" type="info" />
      </s-empty-state>
    );
  }
  return isConnected ? null : <OfflineBanner />;
}

function ProductListScreen() {
  const { i18n } = shopify;
  const [searchText, setSearchText] = useState("");
  const [hasOpenFailed, setHasOpenFailed] = useState(false);
  const searchTerm = useDebouncedText(searchText.trim());
  const isConnected = useIsConnected();
  const { state: products, loadMore, retryLoadMore, retry } = usePagedRows(searchTerm, isConnected, (after) => loadProductsPage(searchTerm, after));

  const rows = useMemo(() => {
    if (products.status !== "ready") return [];
    if (products.more.status !== "failed") return products.rows;
    return [...products.rows, toRetryRow(i18n.translate("load_more_failed_heading"), products.more.reason)];
  }, [products]);

  async function openProduct(row: unknown) {
    const product = readSelectedProduct(row);
    if (product === null) return;
    setHasOpenFailed(false);
    try {
      await navigation.navigate(SECOND_SCREEN_URL, { state: product });
    } catch {
      setHasOpenFailed(true);
    }
  }

  function activateRow(row: unknown) {
    if (readPath(row, "id") === RETRY_ROW_ID) void retryLoadMore();
    else void openProduct(row);
  }

  return (
    <s-page heading={i18n.translate("modal_heading")}>
      <s-pos-list
        rows={rows}
        itemTemplates={ROW_TEMPLATES}
        loadingMore={products.status === "ready" && products.more.status === "loading"}
        onLoadMore={loadMore}
        onRowClick={(event) => activateRow(event.detail.item)}
      >
        <s-stack slot="header" gap="base">
          <s-search-field placeholder={i18n.translate("search_placeholder")} value={searchText} onInput={(event) => setSearchText(event.currentTarget.value ?? "")} />
          {hasOpenFailed ? (
            <s-banner tone="critical" heading={i18n.translate("open_failed_heading")}>
              {i18n.translate("open_failed_body")}
            </s-banner>
          ) : null}
          <ProductListStatus products={products} searchText={searchTerm} isConnected={isConnected} onRetry={retry} />
        </s-stack>
      </s-pos-list>
    </s-page>
  );
}

function UnreadableProductScreen() {
  const { i18n } = shopify;
  return (
    <s-page heading={i18n.translate("product_heading")}>
      <s-empty-state heading={i18n.translate("open_failed_heading")} subheading={i18n.translate("unreadable_body")}>
        <s-icon slot="graphic" type="alert-circle" />
        <s-button slot="primary-action" onClick={() => navigation.back()}>
          {i18n.translate("back_button")}
        </s-button>
      </s-empty-state>
    </s-page>
  );
}

function toVariantId(globalId: string): number {
  const match = /^gid:\/\/shopify\/ProductVariant\/(\d+)$/.exec(globalId);
  if (match === null) throw new AdminRequestError(shopify.i18n.translate("reason_bad_variant"));
  return Number(match[1]);
}

// The cart API throws errors that carry their own message, such as a variant it cannot add. Show it as it is.
function describeCartFailure(error: unknown): string {
  if (error instanceof AdminRequestError) return error.message;
  if (error instanceof Error && error.message !== "") return error.message;
  return shopify.i18n.translate("reason_cart");
}

function useAddToCart(product: SelectedProduct, variant: VariantRow | null, isOnlyVariant: boolean) {
  const [isAdding, setIsAdding] = useState(false);
  const [failureReason, setFailureReason] = useState<string | null>(null);

  async function add() {
    if (variant === null || isAdding) return;
    const { i18n } = shopify;
    setIsAdding(true);
    setFailureReason(null);
    try {
      // POS asks staff before it oversells. An empty id means they said no, so nothing was added and this screen stays.
      const lineItemId = await shopify.cart.addLineItem(toVariantId(variant.id), 1);
      if (lineItemId === "") return;
      shopify.toast.show(isOnlyVariant ? i18n.translate("toast_added", { product: product.title }) : i18n.translate("toast_added_variant", { product: product.title, variant: variant.title }));
      window.close();
    } catch (error) {
      setFailureReason(describeCartFailure(error));
    } finally {
      setIsAdding(false);
    }
  }

  return { isAdding, failureReason, add, clearFailure: () => setFailureReason(null) };
}

function VariantsStatus({ variants, isConnected, onRetry }: { variants: PagedState<VariantRow>; isConnected: boolean; onRetry: () => void }) {
  const { i18n } = shopify;
  if (!isConnected && variants.status !== "ready") return <OfflineView body={i18n.translate("variants_offline_body")} />;
  if (variants.status === "loading") return <LoadingView text={i18n.translate("variants_loading_text")} />;
  if (variants.status === "failed") return <LoadFailedView heading={i18n.translate("variants_load_failed_heading")} reason={variants.reason} onRetry={onRetry} />;
  if (variants.rows.length > 0) return isConnected ? null : <OfflineBanner />;
  return (
    <s-empty-state heading={i18n.translate("no_variants_heading")} subheading={i18n.translate("no_variants_body")}>
      <s-icon slot="graphic" type="info" />
    </s-empty-state>
  );
}

function ProductScreen({ product }: { product: SelectedProduct }) {
  const { i18n } = shopify;
  const isConnected = useIsConnected();
  const { state: variants, loadMore, retryLoadMore, retry } = usePagedRows(product.id, isConnected, (after) => loadVariantsPage(product.id, after));
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadedRows = variants.status === "ready" ? variants.rows : [];
  const isOnlyVariant = variants.status === "ready" && !variants.hasNextPage && loadedRows.length === 1;
  const chosenVariant = isOnlyVariant ? (loadedRows[0] ?? null) : (loadedRows.find((row) => row.id === selectedId) ?? null);
  const cart = useAddToCart(product, chosenVariant, isOnlyVariant);

  const rows = useMemo(() => {
    if (variants.status !== "ready" || isOnlyVariant) return [];
    const variantRows = variants.rows.map((row) => ({ ...row, isSelected: row.id === selectedId, selectedLabel: i18n.translate("variant_selected") }));
    return variants.more.status === "failed" ? [...variantRows, toRetryRow(i18n.translate("more_variants_failed_heading"), variants.more.reason)] : variantRows;
  }, [variants, selectedId, isOnlyVariant]);

  function activateRow(row: unknown) {
    const id = readPath(row, "id");
    if (id === RETRY_ROW_ID) void retryLoadMore();
    else if (typeof id === "string") {
      cart.clearFailure();
      setSelectedId(id);
    }
  }

  return (
    <s-page heading={i18n.translate("product_heading")}>
      <s-button slot="secondary-actions" variant="primary" loading={cart.isAdding} disabled={chosenVariant === null || cart.isAdding} onClick={cart.add}>
        {i18n.translate("add_button")}
      </s-button>
      <s-pos-list
        rows={rows}
        itemTemplates={ROW_TEMPLATES}
        loadingMore={variants.status === "ready" && variants.more.status === "loading"}
        onLoadMore={loadMore}
        onRowClick={(event) => activateRow(event.detail.item)}
      >
        <s-stack slot="header" gap="base">
          {cart.failureReason === null ? null : (
            <s-banner tone="critical" heading={i18n.translate("add_failed_heading")}>
              {i18n.translate("add_failed_body", { reason: cart.failureReason })}
            </s-banner>
          )}
          <s-heading>{product.title}</s-heading>
          {isOnlyVariant && chosenVariant !== null ? <s-text>{chosenVariant.price}</s-text> : null}
          {isOnlyVariant && chosenVariant !== null && chosenVariant.subtitle !== "" ? <s-text color="subdued">{chosenVariant.subtitle}</s-text> : null}
          {rows.length > 0 ? <s-text color="subdued">{i18n.translate("choose_variant_heading")}</s-text> : null}
          <VariantsStatus variants={variants} isConnected={isConnected} onRetry={retry} />
        </s-stack>
      </s-pos-list>
    </s-page>
  );
}
