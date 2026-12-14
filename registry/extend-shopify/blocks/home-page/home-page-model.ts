// At most one banner. A failed metrics request replaces the attention banner, so the two never stack (BFS-10).
export type Attention = {
  heading: string;
  body: string;
  actionLabel: string;
  actionHref: string;
};

export type HomeBanner = { kind: "metrics-failed" } | { kind: "attention"; attention: Attention };

export function selectHomeBanner(hasMetricsFailed: boolean, attention: Attention | null): HomeBanner | null {
  if (hasMetricsFailed) return { kind: "metrics-failed" };
  if (!attention) return null;
  return { kind: "attention", attention };
}

export type MetricTrend = {
  direction: "up" | "down";
  /** A short change, such as "4%". The arrow says which way. */
  label: string;
};

export type HomeMetric = {
  id: string;
  label: string;
  /** A formatted count, such as "12". The page shows it as given, and never truncates it. */
  value: string;
  /** A page in the admin. Metrics stay here even when a fuller report lives somewhere else. */
  href: string;
  trend: MetricTrend | null;
  /** This metric failed on its own. The others can still show. */
  hasFailed: boolean;
};

export type RecentRecord = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

export type HomeCallout = {
  heading: string;
  body: string;
  actionLabel: string;
  actionHref: string;
  dismissLabel: string;
  /** Three words or fewer. Shown with the Toast API when the merchant dismisses the callout. */
  dismissToast: string;
};

export type HomePageContent = {
  metrics: readonly HomeMetric[];
  recentRecords: readonly RecentRecord[];
  attention: Attention | null;
  callout: HomeCallout | null;
};

/** Metrics or recent records, so the page is never only a guide, a callout or a welcome line (HOM-05). */
export function hasLiveHomeContent(content: HomePageContent): boolean {
  const hasReadyMetric = content.metrics.some((metric) => !metric.hasFailed);
  return hasReadyMetric || content.recentRecords.length > 0;
}
