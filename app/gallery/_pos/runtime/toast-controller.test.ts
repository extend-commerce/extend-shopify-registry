import { describe, expect, it, vi } from "vitest";

import { createToastController, TOAST_DURATION_MS } from "./toast-controller";

function createFakeTimers() {
  const scheduled = new Map<number, () => void>();
  let nextHandle = 1;
  return {
    timers: {
      schedule(callback: () => void) {
        scheduled.set(nextHandle, callback);
        return nextHandle++;
      },
      cancel(handle: number) {
        scheduled.delete(handle);
      },
    },
    fireAll() {
      for (const callback of [...scheduled.values()]) callback();
      scheduled.clear();
    },
    pendingCount: () => scheduled.size,
  };
}

describe("the toast controller", () => {
  it("shows a toast and hides it after three seconds", () => {
    const fake = createFakeTimers();
    const onChange = vi.fn();
    createToastController(onChange, fake.timers).show("Saved");
    expect(onChange).toHaveBeenLastCalledWith("Saved");
    expect(TOAST_DURATION_MS).toBe(3000);
    fake.fireAll();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("replaces the toast on screen and restarts the timer", () => {
    const fake = createFakeTimers();
    const onChange = vi.fn();
    const toasts = createToastController(onChange, fake.timers);
    toasts.show("One");
    toasts.show("Two");
    expect(fake.pendingCount()).toBe(1);
    expect(onChange).toHaveBeenLastCalledWith("Two");
  });

  it("cancels the pending hide when disposed", () => {
    const fake = createFakeTimers();
    const toasts = createToastController(vi.fn(), fake.timers);
    toasts.show("One");
    toasts.dispose();
    expect(fake.pendingCount()).toBe(0);
  });
});
