"use client";

import { useState } from "react";

import { OnboardingPage } from "@/registry/extend-shopify/blocks/onboarding/onboarding-page";
import { type GuideStatus } from "@/registry/extend-shopify/blocks/onboarding/setup-guide-model";

import { getOnboardingScene } from "./onboarding-sample-data";
import { type PreviewSelection } from "./preview-definitions";

// The rest of the home page. It stays when the guide is dismissed or removed (HOM-05).
function RecentActivity() {
  return (
    <s-section heading="Recent activity">
      <s-text color="subdued">Price list changes from the last 7 days show up here</s-text>
    </s-section>
  );
}

export function OnboardingPreview({ selection }: { selection: PreviewSelection }) {
  const scene = getOnboardingScene(selection.state);
  const [completedStepIds, setCompletedStepIds] = useState(scene.completedStepIds);
  const [status, setStatus] = useState<GuideStatus>(scene.status);

  // A real app works this out from its data. The preview lets the merchant tick a step to play that.
  function toggleStep(stepId: string, isComplete: boolean): void {
    setCompletedStepIds((current) =>
      isComplete ? [...current, stepId] : current.filter((completedId) => completedId !== stepId),
    );
  }

  return (
    <OnboardingPage
      steps={scene.steps}
      completedStepIds={completedStepIds}
      subheading="Finish these steps to start using price lists"
      status={status}
      isLoading={scene.isLoading}
      onToggleStep={toggleStep}
      onDismiss={() => setStatus("dismissed")}
      onRemove={() => setStatus("removed")}
      onResume={() => setStatus("active")}
    >
      <RecentActivity />
    </OnboardingPage>
  );
}
