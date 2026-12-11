import { type GuideStatus, type SetupStep } from "@/registry/extend-shopify/blocks/onboarding/setup-guide-model";

export const SETUP_STEPS: SetupStep[] = [
  {
    id: "create-price-list",
    heading: "Add a price list",
    description: "Start with one list. You can change its prices at any time",
    actionLabel: "Create price list",
    actionHref: "#",
  },
  {
    id: "choose-currency",
    heading: "Choose your currency",
    description: "We use your currency to show prices the same way everywhere",
    actionLabel: "Open settings",
    actionHref: "#",
  },
  {
    id: "add-customers",
    heading: "Add customers",
    description: "Choose who gets the prices on a list",
    actionLabel: "Add customers",
    actionHref: "#",
  },
  {
    id: "turn-on-ledger-sync",
    heading: "Turn on ledger sync",
    description: "Send invoices to your ledger as customers pay",
    actionLabel: "Set up ledger sync",
    actionHref: "#",
  },
];

const WORST_CASE_STEPS: SetupStep[] = [
  {
    id: "worst-1",
    heading: "Add your first wholesale price list for distributors in the northern territories",
    description:
      "Start with one list for your largest distributor. You can change its prices, its currency and its customers at any time, and you can copy it to make the next one",
    actionLabel: "Create wholesale price list for distributors",
    actionHref: "#",
  },
  ...SETUP_STEPS.slice(1).map((step) => ({ ...step, id: `worst-${step.id}` })),
  {
    id: "worst-5",
    heading: "Review notification settings",
    description: "We use your answers to choose which updates we send you and how often we send them",
    actionLabel: "Open notification settings",
    actionHref: "#",
  },
];

export type OnboardingScene = {
  steps: SetupStep[];
  completedStepIds: string[];
  status: GuideStatus;
  isLoading: boolean;
};

export function getOnboardingScene(state: string): OnboardingScene {
  const allIds = SETUP_STEPS.map((step) => step.id);
  if (state === "in-progress") return { steps: SETUP_STEPS, completedStepIds: allIds.slice(0, 2), status: "active", isLoading: false };
  if (state === "all-done") return { steps: SETUP_STEPS, completedStepIds: allIds, status: "active", isLoading: false };
  if (state === "dismissed") return { steps: SETUP_STEPS, completedStepIds: allIds.slice(0, 1), status: "dismissed", isLoading: false };
  if (state === "loading") return { steps: SETUP_STEPS, completedStepIds: [], status: "active", isLoading: true };
  if (state === "worst-case") {
    return { steps: WORST_CASE_STEPS, completedStepIds: [WORST_CASE_STEPS[1].id], status: "active", isLoading: false };
  }
  return { steps: SETUP_STEPS, completedStepIds: [], status: "active", isLoading: false };
}
