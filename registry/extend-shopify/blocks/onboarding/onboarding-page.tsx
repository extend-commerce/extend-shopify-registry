"use client";

import { type ReactNode } from "react";

import { SetupGuide, type SetupGuideProps } from "./setup-guide";
import { LoadingSection } from "./setup-guide-states";
import { assertStepLimit, canResumeGuide, limitSteps, summarizeProgress, type GuideStatus } from "./setup-guide-model";

export type OnboardingPageProps = SetupGuideProps & {
  /** Keep this on your backend, so a dismissed guide stays hidden on another device. */
  status: GuideStatus;
  isLoading?: boolean;
  /** Bring a dismissed guide back, so merchants can finish setup later. */
  onResume: () => void;
  /** The rest of your home page. It stays when the guide is dismissed or removed, so the page is never just a welcome message. */
  children?: ReactNode;
};

export function OnboardingPage({ status, isLoading = false, onResume, children, ...guideProps }: OnboardingPageProps) {
  const shownSteps = limitSteps(guideProps.steps);
  assertStepLimit(shownSteps);
  const progress = summarizeProgress(shownSteps, guideProps.completedStepIds);

  return (
    <s-page heading="Home" inlineSize="large">
      {canResumeGuide(status, progress) && (
        <s-button slot="secondary-actions" variant="secondary" onClick={onResume}>
          Show setup guide
        </s-button>
      )}
      {isLoading ? <LoadingSection /> : status === "active" && <SetupGuide {...guideProps} />}
      {children}
    </s-page>
  );
}
