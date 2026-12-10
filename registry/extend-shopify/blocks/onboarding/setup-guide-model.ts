/** `active` shows the guide. `dismissed` hides it until the merchant brings it back. `removed` is gone for good, which is only offered once every step is done. */
export type GuideStatus = "active" | "dismissed" | "removed";

export type SetupStep = {
  id: string;
  heading: string;
  /** One or two short sentences. When the step asks the merchant for something, say why you ask. */
  description: string;
  /** Names the next step, verb first. */
  actionLabel: string;
  /** The page that does the work. */
  actionHref: string;
  /** An optional 80 px illustration. It is decorative, so it needs no text. */
  imageUrl?: string;
};

export type SetupProgress = {
  completedCount: number;
  totalCount: number;
  isComplete: boolean;
  firstIncompleteStepId: string | null;
  label: string;
};

export const MAX_SETUP_STEPS = 5;

export function describeStepLimitBroken(stepCount: number): string {
  return `A setup guide has at most ${MAX_SETUP_STEPS} steps (Built for Shopify 4.2.2). Got ${stepCount}. Cut the steps that aren't needed to start using the app.`;
}

/** The steps the guide shows. A sixth step is dropped, so a merchant's page never breaks over it. */
export function limitSteps(steps: readonly SetupStep[]): readonly SetupStep[] {
  return steps.slice(0, MAX_SETUP_STEPS);
}

/** Throws when the guide has no steps, breaks the step limit (Built for Shopify 4.2.2) or repeats an id. */
export function assertStepLimit(steps: readonly SetupStep[]): void {
  if (steps.length === 0) throw new Error("A setup guide needs at least one step.");
  if (steps.length > MAX_SETUP_STEPS) throw new Error(describeStepLimitBroken(steps.length));
  const ids = new Set<string>();
  for (const step of steps) {
    if (ids.has(step.id)) throw new Error(`Two setup steps share the id "${step.id}".`);
    ids.add(step.id);
  }
}

export function summarizeProgress(steps: readonly SetupStep[], completedStepIds: readonly string[]): SetupProgress {
  const completed = new Set(completedStepIds);
  const completedCount = steps.filter((step) => completed.has(step.id)).length;
  const totalCount = steps.length;
  const firstIncomplete = steps.find((step) => !completed.has(step.id));
  return {
    completedCount,
    totalCount,
    isComplete: completedCount === totalCount,
    firstIncompleteStepId: firstIncomplete?.id ?? null,
    label: `${completedCount} of ${totalCount} ${totalCount === 1 ? "step" : "steps"} completed`,
  };
}

/** A dismissed guide that still has steps to finish can be brought back. A finished one has nothing left to bring back. */
export function canResumeGuide(status: GuideStatus, progress: SetupProgress): boolean {
  return status === "dismissed" && !progress.isComplete;
}
