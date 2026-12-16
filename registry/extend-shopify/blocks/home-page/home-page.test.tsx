// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HomePage, type HomePageProps } from "./home-page";
import { type HomePageContent } from "./home-page-model";
import { type SetupStep } from "../onboarding/setup-guide-model";

const STEPS: SetupStep[] = [
  {
    id: "create-price-list",
    heading: "Add a price list",
    description: "Start with one list. You can change its prices at any time",
    actionLabel: "Create price list",
    actionHref: "#new",
  },
];

const PERIOD = "Last 7 days, compared with the 7 days before";

const CONTENT: HomePageContent = {
  metricsPeriod: PERIOD,
  metrics: [
    {
      id: "price-lists",
      label: "Price lists",
      value: "12",
      href: "#price-lists",
      goodDirection: "up",
      trend: { direction: "up", label: "4%" },
      hasFailed: false,
    },
    {
      id: "customers",
      label: "Customers on a list",
      value: "48",
      href: "#customers",
      goodDirection: "up",
      trend: null,
      hasFailed: false,
    },
  ],
  recentRecords: [{ id: "1", title: "Standard wholesale", detail: "Updated Dec 8, 2026", href: "#standard-wholesale" }],
  attention: {
    heading: "3 price lists have no customers",
    body: "Add customers so those lists apply",
    actionLabel: "Review price lists",
    actionHref: "#price-lists",
  },
  callout: {
    heading: "Import your prices",
    body: "A CSV can fill a price list you already created",
    actionLabel: "Import prices",
    actionHref: "#import",
    dismissLabel: "Dismiss import prices",
    dismissToast: "Import prices dismissed",
  },
};

const EMPTY_CONTENT: Partial<HomePageContent> = {
  metrics: CONTENT.metrics.map((metric) => ({ ...metric, value: "0", trend: null })),
  recentRecords: [],
  attention: null,
  callout: null,
};

function props(overrides: Partial<HomePageProps> = {}): HomePageProps {
  return {
    steps: STEPS,
    completedStepIds: [],
    subheading: "Finish these steps to start using price lists",
    status: "active",
    content: CONTENT,
    createHref: "#new",
    browseHref: "#price-lists",
    learnMoreHref: "https://help.shopify.com",
    onToggleStep: vi.fn(),
    onDismiss: vi.fn(),
    onRemove: vi.fn(),
    onResume: vi.fn(),
    onRetryMetrics: vi.fn(),
    onRetryMetric: vi.fn(),
    onDismissAttention: vi.fn(),
    onDismissCallout: vi.fn(),
    ...overrides,
  };
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  Object.assign(globalThis, { shopify: { toast: { show: vi.fn() } } });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function renderPage(overrides: Partial<HomePageProps> = {}): HomePageProps {
  const pageProps = props(overrides);
  act(() => {
    root.render(<HomePage {...pageProps} />);
  });
  return pageProps;
}

function findByLabel(label: string): HTMLElement | null {
  return container.querySelector(`[accessibilitylabel="${label}"]`);
}

function findButton(label: string): HTMLElement | undefined {
  return [...container.querySelectorAll("s-button")].find((button) => button.textContent === label);
}

describe("HomePage", () => {
  it("names what is loading and hides the metrics", () => {
    renderPage({ isLoading: true });

    expect(container.textContent).toContain("Loading home");
    expect(container.textContent).not.toContain("12");
    expect(container.querySelectorAll("s-banner")).toHaveLength(0);
  });

  it("shows the guide, the metrics and one attention banner while the app is in use", () => {
    renderPage();

    expect(container.querySelector('[heading="Setup guide"]')).not.toBeNull();
    expect(container.textContent).toContain("12");
    expect(container.textContent).toContain("48");
    expect(container.querySelector('[heading="3 price lists have no customers"]')).not.toBeNull();
    expect(container.querySelector('[heading="Import your prices"]')).not.toBeNull();
    expect(container.textContent).toContain("Standard wholesale");
    expect(container.querySelectorAll("s-banner")).toHaveLength(1);
  });

  it("keeps the metrics and the recent records when the guide and the callout are dismissed", () => {
    renderPage({ status: "dismissed", completedStepIds: [], content: { ...CONTENT, attention: null, callout: null } });

    expect(container.querySelector('[heading="Setup guide"]')).toBeNull();
    expect(container.textContent).not.toContain("A CSV can fill a price list you already created");
    expect(container.textContent).toContain("12");
    expect(container.textContent).toContain("Standard wholesale");
    expect(container.textContent).toContain("Show setup guide");
    expect(container.querySelectorAll("s-banner")).toHaveLength(0);
  });

  it("keeps the attention banner when the metrics failed, and shows the failure with Retry in the metrics section", () => {
    const pageProps = renderPage({ hasMetricsFailed: true, content: { ...CONTENT, callout: null } });

    expect(container.querySelectorAll("s-banner")).toHaveLength(1);
    expect(container.querySelector('[heading="3 price lists have no customers"]')).not.toBeNull();
    expect(container.querySelector('[heading="Metrics couldn’t be loaded"]')).toBeNull();
    const section = container.querySelector('s-section[accessibilitylabel^="Price list metrics"]');
    expect(section?.textContent).toContain("Metrics couldn’t be loaded");
    expect(section?.textContent).not.toContain("12");
    expect(container.textContent).toContain("Standard wholesale");

    act(() => section?.querySelector("s-button")?.click());

    expect(pageProps.onRetryMetrics).toHaveBeenCalledOnce();
  });

  it("shows the loaded metric beside the one that failed", () => {
    const metrics = CONTENT.metrics.map((metric) => (metric.id === "customers" ? { ...metric, hasFailed: true } : metric));
    const pageProps = renderPage({ content: { ...CONTENT, metrics, attention: null, callout: null } });

    expect(container.textContent).toContain("12");
    expect(container.textContent).toContain("Couldn’t load");
    expect(container.querySelectorAll("s-banner")).toHaveLength(0);

    act(() => findButton("Retry")?.click());

    expect(pageProps.onRetryMetric).toHaveBeenCalledWith("customers");
  });

  it("tells the app when the callout is dismissed, and shows the toast at once", () => {
    const pageProps = renderPage();

    act(() => findByLabel("Dismiss import prices")?.click());

    expect(pageProps.onDismissCallout).toHaveBeenCalledOnce();
    expect(shopify.toast.show).toHaveBeenCalledWith("Import prices dismissed");
  });

  it("says the period once for the row, and the section label says the same", () => {
    renderPage();

    expect(container.textContent?.split(PERIOD)).toHaveLength(2);
    expect(container.querySelector(`s-section[accessibilitylabel="Price list metrics. ${PERIOD}"]`)).not.toBeNull();
  });

  it("says no period when no metric has a trend", () => {
    const metrics = CONTENT.metrics.map((metric) => ({ ...metric, trend: null }));
    renderPage({ content: { ...CONTENT, metrics } });

    expect(container.textContent).not.toContain(PERIOD);
    expect(container.querySelector('s-section[accessibilitylabel="Price list metrics"]')).not.toBeNull();
  });

  it("reads a fall as good when a lower number is the good direction", () => {
    const metrics = [
      { ...CONTENT.metrics[0], goodDirection: "down" as const, trend: { direction: "down" as const, label: "9%" } },
      { ...CONTENT.metrics[1], goodDirection: "down" as const, trend: { direction: "up" as const, label: "3%" } },
    ];
    renderPage({ content: { ...CONTENT, metrics } });

    const badges = [...container.querySelectorAll("s-badge")];
    expect(badges.map((badge) => [badge.textContent, badge.getAttribute("tone")])).toEqual([
      ["9%", "success"],
      ["3%", "critical"],
    ]);
  });

  it("keeps the callout button secondary, so only the page action and the guide step are primary", () => {
    renderPage();

    const calloutButton = findButton("Import prices");
    expect(calloutButton?.getAttribute("variant")).toBe("secondary");
    expect(calloutButton?.getAttribute("slot")).toBe("secondary-actions");
    const primaryLabels = [...container.querySelectorAll('s-button[variant="primary"]')].map((button) => button.textContent);
    expect(primaryLabels).toEqual(["Create price list", "Create price list"]);
  });

  it("shows an empty recent list with text only while the guide is open", () => {
    renderPage({ content: { ...CONTENT, ...EMPTY_CONTENT } });

    expect(container.textContent).toContain("0 of 1 step completed");
    const emptyState = container.querySelector('[heading="No price lists yet"]');
    expect(emptyState).not.toBeNull();
    expect(emptyState?.querySelector("s-button")).toBeNull();
    expect(container.querySelectorAll('s-button[variant="primary"]')).toHaveLength(2);
  });

  it("offers a secondary action in the empty recent list once the guide is dismissed", () => {
    renderPage({ status: "dismissed", content: { ...CONTENT, ...EMPTY_CONTENT } });

    const action = container.querySelector('[heading="No price lists yet"] s-button');
    expect(action?.textContent).toBe("Create price list");
    expect(action?.getAttribute("variant")).toBe("secondary");
    expect(action?.getAttribute("slot")).toBe("secondary-actions");
    expect(container.querySelectorAll('s-button[variant="primary"]')).toHaveLength(1);
  });
});
