// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { OnboardingPage } from "./onboarding-page";
import { type GuideStatus, type SetupStep } from "./setup-guide-model";
import { SetupGuide } from "./setup-guide";

class FakeCheckbox extends HTMLElement {
  checked = false;
}

const STEPS: SetupStep[] = [
  { id: "one", heading: "Add a price list", description: "Start with one list", actionLabel: "Create price list", actionHref: "/app/price-lists/new" },
  { id: "two", heading: "Add customers", description: "Choose who gets the prices", actionLabel: "Add customers", actionHref: "/app/customers" },
  { id: "three", heading: "Review settings", description: "We use these to word your emails", actionLabel: "Open settings", actionHref: "/app/settings" },
];

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  customElements.define("s-checkbox", FakeCheckbox);
  customElements.define("s-progress", class extends HTMLElement {});
});

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function renderGuide(overrides: Partial<Parameters<typeof SetupGuide>[0]> = {}) {
  const handlers = { onToggleStep: vi.fn(), onDismiss: vi.fn(), onRemove: vi.fn() };
  act(() => {
    root.render(
      <SetupGuide steps={STEPS} completedStepIds={[]} subheading="Get ready to sell" {...handlers} {...overrides} />,
    );
  });
  return handlers;
}

function findByLabel(label: string): HTMLElement | null {
  return container.querySelector(`[accessibilitylabel="${label}"]`);
}

describe("SetupGuide", () => {
  it("shows the progress in words and opens only the first step that is not done", () => {
    renderGuide({ completedStepIds: ["one"] });

    expect(container.textContent).toContain("1 of 3 steps completed");
    expect(container.textContent).toContain("Choose who gets the prices");
    expect(container.textContent).not.toContain("Start with one list");
    expect(container.textContent).not.toContain("We use these to word your emails");
  });

  it("gives a step's action the page it goes to", () => {
    renderGuide();

    const action = [...container.querySelectorAll("s-button")].find((button) => button.textContent === "Create price list");

    expect(action?.getAttribute("href")).toBe("/app/price-lists/new");
  });

  it("opens another step when the merchant asks, and keeps it open after the next step changes", () => {
    renderGuide();

    act(() => findByLabel("Show details for Review settings")?.click());

    expect(container.textContent).toContain("We use these to word your emails");
    expect(findByLabel("Hide details for Review settings")).not.toBeNull();
  });

  it("closes the first step when the merchant hides it", () => {
    renderGuide();

    act(() => findByLabel("Hide details for Add a price list")?.click());

    expect(container.textContent).not.toContain("Start with one list");
  });

  it("can be dismissed", () => {
    const { onDismiss } = renderGuide();

    act(() => findByLabel("Dismiss guide")?.click());

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("tells the app when the merchant ticks a step", () => {
    const { onToggleStep } = renderGuide();
    const checkbox = container.querySelector<FakeCheckbox>('s-checkbox[label="Add customers"]');
    if (!checkbox) throw new Error("The step checkbox was not rendered");

    act(() => {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event("change"));
    });

    expect(onToggleStep).toHaveBeenCalledWith("two", true);
  });

  it("puts a checkbox back when the app does not complete the step", async () => {
    renderGuide();
    const checkbox = container.querySelector<FakeCheckbox>('s-checkbox[label="Add customers"]');
    if (!checkbox) throw new Error("The step checkbox was not rendered");

    await act(async () => {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event("change"));
      await Promise.resolve();
    });

    expect(checkbox.checked).toBe(false);
  });

  it("shows one quiet confirmation and a way to remove the guide once every step is done", () => {
    const { onRemove } = renderGuide({ completedStepIds: ["one", "two", "three"] });

    expect(container.querySelector('[role="status"]')?.textContent).toContain("Setup is complete");
    expect(container.textContent).toContain("3 of 3 steps completed");
    expect(container.textContent).not.toContain("Choose who gets the prices");
    expect(findByLabel("Dismiss guide")).toBeNull();

    const remove = [...container.querySelectorAll("s-button")].find((button) => button.textContent === "Remove guide");
    act(() => remove?.click());

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  describe("with more than five steps", () => {
    const sixSteps = Array.from({ length: 6 }, (_, index) => ({
      ...STEPS[0],
      id: `step-${index}`,
      heading: `Step number ${index}`,
    }));

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
    });

    it("shows the first five steps and does not break the page", () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);

      renderGuide({ steps: sixSteps });

      expect(findByLabel("Show details for Step number 4")).not.toBeNull();
      expect(findByLabel("Show details for Step number 5")).toBeNull();
      expect(container.textContent).toContain("0 of 5 steps completed");
    });

    it("warns in development", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

      renderGuide({ steps: sixSteps });

      expect(warn).toHaveBeenCalledWith(expect.stringMatching(/at most 5 steps.*got 6/i));
    });

    it("stays quiet in production", () => {
      vi.stubEnv("NODE_ENV", "production");
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

      renderGuide({ steps: sixSteps });

      expect(warn).not.toHaveBeenCalled();
    });
  });
});

describe("OnboardingPage", () => {
  function renderPage(status: GuideStatus, completedStepIds: string[] = []) {
    const onResume = vi.fn();
    act(() => {
      root.render(
        <OnboardingPage
          steps={STEPS}
          completedStepIds={completedStepIds}
          subheading="Get ready to sell"
          status={status}
          onToggleStep={vi.fn()}
          onDismiss={vi.fn()}
          onRemove={vi.fn()}
          onResume={onResume}
        >
          <s-section heading="Recent activity" />
        </OnboardingPage>,
      );
    });
    return { onResume };
  }

  function findButton(text: string): Element | undefined {
    return [...container.querySelectorAll("s-button")].find((button) => button.textContent === text);
  }

  it("shows the guide and the rest of the home page while the guide is active", () => {
    renderPage("active");

    expect(container.textContent).toContain("0 of 3 steps completed");
    expect(container.querySelector('s-section[heading="Recent activity"]')).not.toBeNull();
    expect(findButton("Show setup guide")).toBeUndefined();
  });

  it("hides the guide when dismissed, keeps the page, and offers to bring it back", () => {
    const { onResume } = renderPage("dismissed", ["one"]);

    expect(container.textContent).not.toContain("1 of 3 steps completed");
    expect(container.querySelector('s-section[heading="Recent activity"]')).not.toBeNull();

    act(() => (findButton("Show setup guide") as HTMLElement).click());

    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it("offers nothing to bring back once the guide is removed", () => {
    renderPage("removed", ["one", "two", "three"]);

    expect(findButton("Show setup guide")).toBeUndefined();
    expect(container.textContent).not.toContain("Setup is complete");
  });

  it("shows a named spinner while the merchant's progress loads", () => {
    act(() => {
      root.render(
        <OnboardingPage
          steps={STEPS}
          completedStepIds={[]}
          subheading="Get ready to sell"
          status="active"
          isLoading
          onToggleStep={vi.fn()}
          onDismiss={vi.fn()}
          onRemove={vi.fn()}
          onResume={vi.fn()}
        />,
      );
    });

    expect(container.textContent).toContain("Loading setup guide");
    expect(container.textContent).not.toContain("steps completed");
  });
});
