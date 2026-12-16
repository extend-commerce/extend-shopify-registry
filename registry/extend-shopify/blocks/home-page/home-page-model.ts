// At most one banner, and only for what needs attention. A failed metrics request is shown in the metrics section instead, so it never hides the attention banner (BFS-10).
export type Attention = {
  heading: string;
  body: string;
  actionLabel: string;
  actionHref: string;
};

export type MetricTrend = {
  direction: "up" | "down";
  /** A short change, such as "4%". The arrow says which way. */
  label: string;
};

/** Which way the number should move. A fall is not always bad. */
export type MetricGoodDirection = "up" | "down";

export type TrendTone = "success" | "critical";

export function describeTrendTone(direction: MetricTrend["direction"], goodDirection: MetricGoodDirection): TrendTone {
  return direction === goodDirection ? "success" : "critical";
}

export type HomeMetric = {
  id: string;
  label: string;
  /** A formatted count, such as "12". The page shows it as given, and never truncates it. */
  value: string;
  /** A page in the admin. Metrics stay here even when a fuller report lives somewhere else. */
  href: string;
  /** Which way is good for this number, so a fall in a count of problems reads as good. */
  goodDirection: MetricGoodDirection;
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
  /** The period every trend covers, said once for the row. For example "Last 7 days, compared with the 7 days before". */
  metricsPeriod: string;
  recentRecords: readonly RecentRecord[];
  attention: Attention | null;
  callout: HomeCallout | null;
};

/** Metrics or recent records, so the page is never only a guide, a callout or a welcome line (HOM-05). */
export function hasLiveHomeContent(content: HomePageContent): boolean {
  const hasReadyMetric = content.metrics.some((metric) => !metric.hasFailed);
  return hasReadyMetric || content.recentRecords.length > 0;
}

/** The period to show above the metrics, or null when no loaded metric has a trend for it to explain. */
export function describeMetricsPeriod(metrics: readonly HomeMetric[], metricsPeriod: string): string | null {
  const hasTrend = metrics.some((metric) => !metric.hasFailed && metric.trend !== null);
  return hasTrend ? metricsPeriod : null;
}

/** The metrics section has no visible heading, so its label carries the period the page shows. */
export function describeMetricsLabel(period: string | null): string {
  return period ? `Price list metrics. ${period}` : "Price list metrics";
}
