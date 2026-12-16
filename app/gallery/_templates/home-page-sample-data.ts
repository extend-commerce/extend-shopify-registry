import { type GuideStatus, type SetupStep } from "@/registry/extend-shopify/blocks/onboarding/setup-guide-model";
import {
  type HomeMetric,
  type HomePageContent,
  type RecentRecord,
} from "@/registry/extend-shopify/blocks/home-page/home-page-model";
import { type ThemeBlockStatus } from "@/registry/extend-shopify/blocks/home-page/theme-extensions";

import { getOnboardingScene } from "./onboarding-sample-data";

// Said once for the row. Every trend below covers it.
const METRICS_PERIOD = "Last 7 days, compared with the 7 days before";

const WORKING_METRICS: readonly HomeMetric[] = [
  {
    id: "price-lists",
    label: "Price lists",
    value: "12",
    href: "#price-lists",
    goodDirection: "up",
    trend: { direction: "up", label: "9%" },
    hasFailed: false,
  },
  {
    id: "customers",
    label: "Customers on a list",
    value: "48",
    href: "#customers",
    goodDirection: "up",
    trend: { direction: "down", label: "4%" },
    hasFailed: false,
  },
  {
    id: "without-customers",
    label: "Lists without customers",
    value: "3",
    href: "#price-lists",
    goodDirection: "down",
    trend: { direction: "down", label: "25%" },
    hasFailed: false,
  },
];

const EMPTY_METRICS: readonly HomeMetric[] = WORKING_METRICS.map((metric) => ({ ...metric, value: "0", trend: null }));

const RECORDS: readonly RecentRecord[] = [
  { id: "standard", title: "Standard wholesale", detail: "Updated Dec 8, 2026", href: "#standard-wholesale" },
  { id: "euro", title: "Euro retail", detail: "Updated Dec 7, 2026", href: "#euro-retail" },
  { id: "staff", title: "Staff prices", detail: "Updated Dec 6, 2026", href: "#staff-prices" },
];

const ATTENTION = {
  heading: "3 price lists have no customers",
  body: "Add customers so those lists apply",
  actionLabel: "Review price lists",
  actionHref: "#price-lists",
};

const CALLOUT = {
  heading: "Import your prices",
  body: "A CSV can fill a price list you already created",
  actionLabel: "Import prices",
  actionHref: "#import",
  dismissLabel: "Dismiss import prices",
  dismissToast: "Import prices dismissed",
};

export const THEME_BLOCKS: readonly ThemeBlockStatus[] = [
  { id: "price-lists/price-list", name: "Price list", isOn: true, isUnavailable: false },
  { id: "price-lists/price-embed", name: "Price embed", isOn: false, isUnavailable: false },
  { id: "price-lists/cart-badge", name: "Cart badge", isOn: false, isUnavailable: true },
];

const WORST_METRICS: readonly HomeMetric[] = [
  {
    id: "price-lists",
    label: "Wholesale price lists opened this week",
    value: "1,248,903",
    href: "#price-lists",
    goodDirection: "up",
    trend: { direction: "up", label: "1,240%" },
    hasFailed: false,
  },
  {
    id: "customers",
    label: "Customers assigned to a wholesale price list",
    value: "98,412",
    href: "#customers",
    goodDirection: "up",
    trend: { direction: "down", label: "12%" },
    hasFailed: false,
  },
  {
    id: "without-customers",
    label: "Wholesale price lists that no customer is assigned to yet",
    value: "3",
    href: "#price-lists",
    goodDirection: "down",
    trend: { direction: "up", label: "50%" },
    hasFailed: false,
  },
];

const WORST_RECORDS: readonly RecentRecord[] = [
  {
    id: "worst-0",
    title: "Northern territories wholesale price list for spring",
    detail: "Updated Dec 8, 2026 after the seasonal import from the ledger",
    href: "#northern",
  },
  ...["Euro retail", "Staff prices", "Summer outlets", "Clearance", "Partner stores", "Campus shops", "Outlet north"].map(
    (title, index) => ({
      id: `worst-${index + 1}`,
      title,
      detail: "Updated Dec 8, 2026 after the seasonal import from the ledger",
      href: `#worst-${index + 1}`,
    }),
  ),
];

const WORST_THEME_BLOCKS: readonly ThemeBlockStatus[] = [
  ...THEME_BLOCKS,
  {
    id: "price-lists/seasonal",
    name: "Seasonal wholesale price list for the northern territories",
    isOn: false,
    isUnavailable: false,
  },
];

export type HomePageScene = {
  steps: readonly SetupStep[];
  completedStepIds: readonly string[];
  guideStatus: GuideStatus;
  isLoading: boolean;
  hasMetricsFailed: boolean;
  content: HomePageContent;
  recoveredMetrics: readonly HomeMetric[];
  themeBlocks: readonly ThemeBlockStatus[];
};

function scene(
  guideState: string,
  content: HomePageContent,
  flags: { isLoading?: boolean; hasMetricsFailed?: boolean; themeBlocks?: readonly ThemeBlockStatus[] } = {},
): HomePageScene {
  const guide = getOnboardingScene(guideState);
  return {
    steps: guide.steps,
    completedStepIds: guide.completedStepIds,
    guideStatus: guide.status,
    isLoading: flags.isLoading ?? false,
    hasMetricsFailed: flags.hasMetricsFailed ?? false,
    content,
    recoveredMetrics: WORKING_METRICS,
    themeBlocks: flags.themeBlocks ?? THEME_BLOCKS,
  };
}

function workingContent(overrides: Partial<HomePageContent> = {}): HomePageContent {
  return { metrics: WORKING_METRICS, metricsPeriod: METRICS_PERIOD, recentRecords: RECORDS, attention: ATTENTION, callout: CALLOUT, ...overrides };
}

export function getHomePageScene(state: string): HomePageScene {
  if (state === "loading") {
    return scene("fresh", workingContent({ metrics: [], recentRecords: [], attention: null, callout: null }), { isLoading: true });
  }
  if (state === "fresh") {
    return scene("fresh", workingContent({ metrics: EMPTY_METRICS, recentRecords: [], attention: null, callout: null }));
  }
  if (state === "dismissed") {
    return scene("dismissed", workingContent({ attention: null, callout: null }));
  }
  if (state === "metrics-failed") {
    return scene("in-progress", workingContent({ metrics: [], callout: null }), { hasMetricsFailed: true });
  }
  if (state === "partial") {
    const metrics = WORKING_METRICS.map((metric) => (metric.id === "customers" ? { ...metric, hasFailed: true } : metric));
    return scene("in-progress", workingContent({ metrics }));
  }
  if (state === "worst-case") {
    return scene(
      "worst-case",
      workingContent({
        metrics: WORST_METRICS,
        recentRecords: WORST_RECORDS,
        callout: {
          ...CALLOUT,
          heading: "Import your prices from last season",
          body: "A CSV can fill a price list you already created. Use the column names from your last export.",
        },
      }),
      { themeBlocks: WORST_THEME_BLOCKS },
    );
  }
  return scene("in-progress", workingContent());
}
