import { effect, Signal } from "@preact/signals";
import { describe, expect, it, vi } from "vitest";

import { createSignalFactory } from "./signal";

describe("a stand-in signal", () => {
  it("calls a new subscriber at once with the current value, then on every change", () => {
    const signal = createSignalFactory().create(1);
    const listener = vi.fn();
    signal.subscribe(listener);
    signal.value = 2;
    expect(listener.mock.calls).toEqual([[1], [2]]);
  });

  it("stops calling a subscriber that unsubscribed", () => {
    const signal = createSignalFactory().create("a");
    const listener = vi.fn();
    const unsubscribe = signal.subscribe(listener);
    unsubscribe();
    signal.value = "b";
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("does not notify when the value is set to the same value", () => {
    const signal = createSignalFactory().create(5);
    const listener = vi.fn();
    signal.subscribe(listener);
    signal.value = 5;
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("shopify.setSignals", () => {
  it("lets an effect that reads `.value` re-run when a signal made before the call changes", () => {
    const factory = createSignalFactory();
    const signal = factory.create(1);
    factory.adoptSignalClass(Signal);
    const seen: number[] = [];
    const stop = effect(() => {
      seen.push(signal.value);
    });
    signal.value = 2;
    stop();
    expect(seen).toEqual([1, 2]);
  });

  it("does the same for a signal made after the call", () => {
    const factory = createSignalFactory();
    factory.adoptSignalClass(Signal);
    const signal = factory.create("a");
    const seen: string[] = [];
    const stop = effect(() => {
      seen.push(signal.value);
    });
    signal.value = "b";
    stop();
    expect(seen).toEqual(["a", "b"]);
  });

  it("rejects a value that is not a class", () => {
    expect(() => createSignalFactory().adoptSignalClass("nope")).toThrow("Signal class");
  });
});
