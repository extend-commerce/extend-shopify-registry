export const TOAST_DURATION_MS = 3000;

export interface ToastController {
  show(message: string): void;
  dispose(): void;
}

interface ToastTimers {
  schedule(callback: () => void, delayMs: number): number;
  cancel(handle: number): void;
}

const BROWSER_TIMERS: ToastTimers = {
  schedule: (callback, delayMs) => window.setTimeout(callback, delayMs),
  cancel: (handle) => window.clearTimeout(handle),
};

/** Shows one toast at a time. A new toast replaces the one on screen, and each hides after three seconds. */
export function createToastController(onChange: (message: string | null) => void, timers: ToastTimers = BROWSER_TIMERS): ToastController {
  let pendingHide: number | undefined;

  function cancelPendingHide(): void {
    if (pendingHide !== undefined) timers.cancel(pendingHide);
    pendingHide = undefined;
  }

  return {
    show(message) {
      cancelPendingHide();
      onChange(message);
      pendingHide = timers.schedule(() => {
        pendingHide = undefined;
        onChange(null);
      }, TOAST_DURATION_MS);
    },
    dispose: cancelPendingHide,
  };
}
