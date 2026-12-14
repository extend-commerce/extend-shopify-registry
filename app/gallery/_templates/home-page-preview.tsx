"use client";

import { useState } from "react";

import { HomePage } from "@/registry/extend-shopify/blocks/home-page/home-page";
import { type HomeMetric } from "@/registry/extend-shopify/blocks/home-page/home-page-model";
import { ThemeExtensionStatus } from "@/registry/extend-shopify/blocks/home-page/theme-extension-status";
import { type GuideStatus } from "@/registry/extend-shopify/blocks/onboarding/setup-guide-model";

import { installAppBridgeStandIn } from "../_lib/app-bridge-stand-in";
import { getHomePageScene } from "./home-page-sample-data";
import { type PreviewSelection } from "./preview-definitions";

const LEARN_MORE_URL = "https://help.shopify.com";
const RETRY_DELAY_MS = 600;

// Templates read the global `shopify`, so it must exist before a dismiss shows a toast.
installAppBridgeStandIn();

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function HomePageScene({ selection }: { selection: PreviewSelection }) {
  const scene = getHomePageScene(selection.state);
  const [completedStepIds, setCompletedStepIds] = useState(scene.completedStepIds);
  const [guideStatus, setGuideStatus] = useState<GuideStatus>(scene.guideStatus);
  const [isCalloutDismissed, setCalloutDismissed] = useState(scene.content.callout === null);
  const [isAttentionDismissed, setAttentionDismissed] = useState(scene.content.attention === null);
  const [metrics, setMetrics] = useState<readonly HomeMetric[]>(scene.content.metrics);
  const [hasMetricsFailed, setMetricsFailed] = useState(scene.hasMetricsFailed);

  // A real app works this out from its data. The preview lets the merchant tick a step to play that.
  function toggleStep(stepId: string, isComplete: boolean): void {
    setCompletedStepIds((current) =>
      isComplete ? [...current, stepId] : current.filter((completedId) => completedId !== stepId),
    );
  }

  // Retry stands in for the request. The preview then shows the metrics a successful response would.
  async function retryMetrics(): Promise<void> {
    await wait(RETRY_DELAY_MS);
    setMetricsFailed(false);
    setMetrics(scene.recoveredMetrics);
  }

  function retryMetric(metricId: string): void {
    setMetrics((current) => current.map((metric) => (metric.id === metricId ? { ...metric, hasFailed: false } : metric)));
  }

  return (
    <HomePage
      steps={scene.steps}
      completedStepIds={completedStepIds}
      subheading="Finish these steps to start using price lists"
      status={guideStatus}
      isLoading={scene.isLoading}
      hasMetricsFailed={hasMetricsFailed}
      content={{
        ...scene.content,
        metrics,
        attention: isAttentionDismissed ? null : scene.content.attention,
        callout: isCalloutDismissed ? null : scene.content.callout,
      }}
      createHref="#new"
      browseHref="#price-lists"
      learnMoreHref={LEARN_MORE_URL}
      themeExtensions={
        selection.options.extensions === "on" ? (
          <ThemeExtensionStatus blocks={scene.themeBlocks} themeEditorHref="#theme-editor" />
        ) : undefined
      }
      onToggleStep={toggleStep}
      onDismiss={() => setGuideStatus("dismissed")}
      onRemove={() => setGuideStatus("removed")}
      onResume={() => setGuideStatus("active")}
      onRetryMetrics={() => {
        void retryMetrics();
      }}
      onRetryMetric={retryMetric}
      onDismissAttention={() => setAttentionDismissed(true)}
      onDismissCallout={() => setCalloutDismissed(true)}
    />
  );
}

export function HomePagePreview({ selection }: { selection: PreviewSelection }) {
  return <HomePageScene key={selection.state} selection={selection} />;
}
