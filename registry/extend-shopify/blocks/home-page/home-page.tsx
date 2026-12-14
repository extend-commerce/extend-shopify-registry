"use client";

import { type ReactNode } from "react";

import { SetupGuide, type SetupGuideProps } from "../onboarding/setup-guide";
import { canResumeGuide, summarizeProgress, type GuideStatus } from "../onboarding/setup-guide-model";

import { selectHomeBanner, type Attention, type HomePageContent } from "./home-page-model";
import { AttentionBanner, CalloutCard, FooterHelp, MetricsSection, RecentRecordsSection } from "./home-page-sections";
import { LoadingSection, MetricsFailedBanner } from "./home-page-states";

export type HomePageProps = SetupGuideProps & {
  /** Keep this on your backend, with the callout and the attention banner, so a dismissal stays put on another device. */
  status: GuideStatus;
  isLoading?: boolean;
  /** The metrics request failed as a whole. One metric failing on its own is `hasFailed` on that metric. */
  hasMetricsFailed?: boolean;
  content: HomePageContent;
  createHref: string;
  browseHref: string;
  learnMoreHref?: string;
  /** The theme extension section, from home-page-theme-extensions. Omit it when the app has no theme app extension. */
  themeExtensions?: ReactNode;
  onResume: () => void;
  onRetryMetrics: () => void;
  onRetryMetric: (metricId: string) => void;
  onDismissAttention: () => void;
  onDismissCallout: () => void;
};

function PageActions({
  createHref,
  browseHref,
  isLoading,
  status,
  steps,
  completedStepIds,
  onResume,
}: HomePageProps) {
  const progress = summarizeProgress(steps, completedStepIds);
  return (
    <>
      <s-button slot="primary-action" variant="primary" href={createHref}>
        Create price list
      </s-button>
      <s-button slot="secondary-actions" href={browseHref}>
        Browse price lists
      </s-button>
      {!isLoading && canResumeGuide(status, progress) && (
        <s-button slot="secondary-actions" onClick={onResume}>
          Show setup guide
        </s-button>
      )}
    </>
  );
}

function HomeBanner({
  hasMetricsFailed,
  attention,
  onRetryMetrics,
  onDismissAttention,
}: {
  hasMetricsFailed: boolean;
  attention: Attention | null;
  onRetryMetrics: () => void;
  onDismissAttention: () => void;
}) {
  const banner = selectHomeBanner(hasMetricsFailed, attention);
  if (banner?.kind === "metrics-failed") return <MetricsFailedBanner onRetry={onRetryMetrics} />;
  if (banner?.kind === "attention") return <AttentionBanner attention={banner.attention} onDismiss={onDismissAttention} />;
  return null;
}

// The guide is the onboarding registry item. A second copy of it here would drift from the step rules.
function Guide({ status, steps, completedStepIds, subheading, onToggleStep, onDismiss, onRemove }: HomePageProps) {
  if (status !== "active") return null;
  return (
    <SetupGuide
      steps={steps}
      completedStepIds={completedStepIds}
      subheading={subheading}
      onToggleStep={onToggleStep}
      onDismiss={onDismiss}
      onRemove={onRemove}
    />
  );
}

function HomeBody(props: HomePageProps) {
  const { hasMetricsFailed = false, content } = props;
  return (
    <>
      <HomeBanner
        hasMetricsFailed={hasMetricsFailed}
        attention={content.attention}
        onRetryMetrics={props.onRetryMetrics}
        onDismissAttention={props.onDismissAttention}
      />
      <Guide {...props} />
      {props.themeExtensions}
      {!hasMetricsFailed && content.metrics.length > 0 && (
        <MetricsSection metrics={content.metrics} onRetryMetric={props.onRetryMetric} />
      )}
      {content.callout && <CalloutCard callout={content.callout} onDismiss={props.onDismissCallout} />}
      <RecentRecordsSection records={content.recentRecords} createHref={props.createHref} />
      {props.learnMoreHref && <FooterHelp learnMoreHref={props.learnMoreHref} />}
    </>
  );
}

export function HomePage(props: HomePageProps) {
  return (
    <s-page heading="Home" inlineSize="large">
      <PageActions {...props} />
      {props.isLoading ? <LoadingSection /> : <HomeBody {...props} />}
    </s-page>
  );
}
