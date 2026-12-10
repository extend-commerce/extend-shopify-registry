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

const MAX_SETUP_STEPS = 5;

/** Throws when the guide breaks the step limit (Built for Shopify 4.2.2) or repeats an id. */
export function assertStepLimit(steps: readonly SetupStep[]): void {
  if (steps.length === 0) throw new Error("A setup guide needs at least one step.");
  if (steps.length > MAX_SETUP_STEPS) {
    throw new Error(
      `A setup guide has at most ${MAX_SETUP_STEPS} steps (Built for Shopify 4.2.2). Got ${steps.length}. Cut the steps that aren't needed to start using the app.`,
    );
  }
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
