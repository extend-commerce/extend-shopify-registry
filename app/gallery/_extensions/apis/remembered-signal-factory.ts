import { createSignalFactory, type SignalFactory } from "../../_pos/apis/signal";

/** What outlives one preview run on a page: the `Signal` class that an extension's bundle handed to `shopify.setSignals`. */
export interface SignalClassMemory {
  signalClass: unknown;
}

/**
 * A signal factory that keeps the `Signal` class it is given in `memory`, and starts a new run with the class a
 * run before it was given. A bundle's module evaluates once per page and calls `setSignals` only then, so a second
 * run on the same page, such as the one React's strict mode starts in development, would otherwise get no re-renders.
 */
export function createRememberedSignalFactory(memory: SignalClassMemory): SignalFactory {
  const factory = createSignalFactory();
  if (memory.signalClass !== undefined) factory.adoptSignalClass(memory.signalClass);
  return {
    create: (initial) => factory.create(initial),
    adoptSignalClass(candidate) {
      factory.adoptSignalClass(candidate);
      memory.signalClass = candidate;
    },
  };
}
