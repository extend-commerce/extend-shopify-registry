import type { SubscribableSignalLike } from "@shopify/ui-extensions/checkout";

import type { SignalFactory, StandInSignal } from "../../_pos/apis/signal";

/** A signal the preview can write. The package's own type is read only, so the stand-in keeps the writable half to itself. */
export interface WritableSubscribableSignal<T> extends SubscribableSignalLike<T> {
  value: T;
}

/**
 * Makes a signal of the shape every checkout and customer account API member has: `value`, `subscribe`, and the
 * deprecated `current` and `destroy` that the package still types. It comes from the preview's signal factory,
 * so `shopify.setSignals` reaches it and a component re-renders when it changes.
 */
export function createSubscribableSignal<T>(signals: SignalFactory, initial: T): WritableSubscribableSignal<T> {
  const signal: StandInSignal<T> = signals.create(initial);
  return {
    get value(): T {
      return signal.value;
    },
    set value(next: T) {
      signal.value = next;
    },
    get current(): T {
      return signal.value;
    },
    subscribe: (listener) => signal.subscribe(listener),
    destroy: async () => {},
  };
}
