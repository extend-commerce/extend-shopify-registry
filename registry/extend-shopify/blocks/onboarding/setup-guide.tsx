"use client";

import { useEffect, useState } from "react";

import { CompleteSection } from "./setup-guide-states";
import { ProgressBar, SetupStepRow } from "./setup-guide-steps";
import {
  assertStepLimit,
  describeStepLimitBroken,
  limitSteps,
  MAX_SETUP_STEPS,
  summarizeProgress,
  type SetupStep,
} from "./setup-guide-model";

export type SetupGuideProps = {
  /** One to five steps (Built for Shopify 4.2.2). The guide shows the first five, and warns in development about the rest. */
  steps: readonly SetupStep[];
  /** The ids of the steps that are done. Work this out from your app's data, so a step marks itself complete. */
  completedStepIds: readonly string[];
  /** One sentence on what the guide gets the merchant to. */
  subheading: string;
  /** The merchant ticked or unticked a step. Save it for a step your app can't detect, and ignore it for one it can. */
  onToggleStep: (stepId: string, isComplete: boolean) => void;
  /** Hide the guide for now. Keep that on your backend, so it stays hidden on another device. */
  onDismiss: () => void;
  /** Remove the guide for good. Only offered once every step is done. */
  onRemove: () => void;
};

export function SetupGuide({ steps: givenSteps, completedStepIds, subheading, onToggleStep, onDismiss, onRemove }: SetupGuideProps) {
  const steps = limitSteps(givenSteps);
  assertStepLimit(steps);
  const progress = summarizeProgress(steps, completedStepIds);
  const givenStepCount = givenSteps.length;
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && givenStepCount > MAX_SETUP_STEPS) {
      console.warn(describeStepLimitBroken(givenStepCount));
    }
  }, [givenStepCount]);
  // A step the merchant opened or closed by hand keeps that. Every other step is open only while it is the next one to do.
  const [openedByHand, setOpenedByHand] = useState<Record<string, boolean>>({});

  if (progress.isComplete) return <CompleteSection progressLabel={progress.label} onRemove={onRemove} />;

  return (
    <s-section heading="Setup guide" subheading={subheading}>
      <s-text slot="supplemental" color="subdued">
        {progress.label}
      </s-text>
      <s-button
        slot="secondary-actions"
        variant="tertiary"
        tone="neutral"
        icon="x"
        accessibilityLabel="Dismiss guide"
        onClick={onDismiss}
      />
      <s-stack gap="base">
        <ProgressBar value={progress.completedCount} max={progress.totalCount} label="Setup progress" />
        <s-stack gap="small">
          {steps.map((step, index) => {
            const isOpen = openedByHand[step.id] ?? step.id === progress.firstIncompleteStepId;
            return (
              <SetupStepRow
                key={step.id}
                step={step}
                isFirst={index === 0}
                isComplete={completedStepIds.includes(step.id)}
                isOpen={isOpen}
                onToggleOpen={() => setOpenedByHand((current) => ({ ...current, [step.id]: !isOpen }))}
                onToggleComplete={(isComplete) => onToggleStep(step.id, isComplete)}
              />
            );
          })}
        </s-stack>
      </s-stack>
    </s-section>
  );
}
