/** The shape of Shopify's `ReadonlySignalLike`, which the package does not export, with a writable value for the stand-in itself. */
export interface StandInSignal<T> {
  value: T;
  subscribe(listener: (value: T) => void): () => void;
}

/** What the preview needs from the `Signal` class an extension hands to `shopify.setSignals`. */
interface TrackingSignal {
  value: unknown;
}
type TrackingSignalClass = new (initial: unknown) => TrackingSignal;

function isTrackingSignalClass(candidate: unknown): candidate is TrackingSignalClass {
  return typeof candidate === "function";
}

class StandInSignalImplementation<T> implements StandInSignal<T> {
  #current: T;
  #tracker: TrackingSignal | undefined;
  readonly #listeners = new Set<(value: T) => void>();

  constructor(initial: T) {
    this.#current = initial;
  }

  // Reading the tracker's value inside a render is what makes `@preact/signals` re-render the component.
  get value(): T {
    void this.#tracker?.value;
    return this.#current;
  }

  set value(next: T) {
    if (Object.is(next, this.#current)) return;
    this.#current = next;
    if (this.#tracker) this.#tracker.value = next;
    for (const listener of [...this.#listeners]) listener(next);
  }

  // Like a `@preact/signals` signal, it calls the listener straight away with the current value.
  subscribe(listener: (value: T) => void): () => void {
    this.#listeners.add(listener);
    listener(this.#current);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  attachTracker(tracker: TrackingSignal): void {
    tracker.value = this.#current;
    this.#tracker = tracker;
  }
}

export interface SignalFactory {
  create<T>(initial: T): StandInSignal<T>;
  /** Called by `shopify.setSignals`. Every signal made so far, and later, reports reads to the extension's own `Signal` class. */
  adoptSignalClass(candidate: unknown): void;
}

/**
 * Makes the signals of one preview. Extensions that import `@shopify/ui-extensions/preact` pass their
 * `Signal` class to `shopify.setSignals`, which lets them read `shopify.cart.current.value` inside a component and
 * get a re-render when it changes.
 */
export function createSignalFactory(): SignalFactory {
  const signals = new Set<{ attachTracker(tracker: TrackingSignal): void }>();
  let signalClass: TrackingSignalClass | undefined;

  return {
    create<T>(initial: T): StandInSignal<T> {
      const signal = new StandInSignalImplementation<T>(initial);
      if (signalClass) signal.attachTracker(new signalClass(initial));
      signals.add(signal);
      return signal;
    },
    adoptSignalClass(candidate: unknown): void {
      if (!isTrackingSignalClass(candidate)) throw new TypeError("shopify.setSignals needs the Signal class from @preact/signals");
      signalClass = candidate;
      for (const signal of signals) signal.attachTracker(new candidate(undefined));
    },
  };
}
