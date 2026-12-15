import { formatNumber } from "../list-page/format-cell-value";

export type MetricGoodDirection = "up" | "down";

export type MetricFormat = "count" | "rate";

export type ReportMetric = {
  id: string;
  label: string;
  value: number;
  format: MetricFormat;
  /** Left out when the previous period has no value. Zero is a value. */
  previousValue?: number;
  /** Which way the number should move. Up is not always an improvement. */
  goodDirection: MetricGoodDirection;
};

export type MetricChange = {
  text: string;
  tone: "success" | "critical" | "neutral";
  icon?: "arrow-up" | "arrow-down";
};

export function formatMetricValue(metric: ReportMetric): string {
  const printed = formatNumber(metric.value);
  return metric.format === "rate" ? `${printed}%` : printed;
}

/**
 * The badge text for the change against the previous period.
 * No previous value, or a previous value of zero when this period is not zero, has no finite percent.
 * Those cases return null so the page draws no badge and never the word infinite.
 */
export function describeMetricChange(metric: ReportMetric): MetricChange | null {
  const { previousValue, value, goodDirection } = metric;
  if (previousValue === undefined || !Number.isFinite(previousValue) || !Number.isFinite(value)) return null;
  if (previousValue === 0) {
    if (value === 0) return { text: "0%", tone: "neutral" };
    return null;
  }

  const ratio = (value - previousValue) / previousValue;
  if (!Number.isFinite(ratio)) return null;
  const percent = Math.round(ratio * 100);
  if (percent === 0) return { text: "0%", tone: "neutral" };

  const direction = percent > 0 ? "up" : "down";
  return {
    text: `${Math.abs(percent)}%`,
    tone: direction === goodDirection ? "success" : "critical",
    icon: direction === "up" ? "arrow-up" : "arrow-down",
  };
}
