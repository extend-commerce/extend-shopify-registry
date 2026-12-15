import type { Capability, Localization, SessionToken, Storage } from "@shopify/ui-extensions/checkout";

import type { SignalFactory } from "../../_pos/apis/signal";
import { EXTENSION_API_VERSION, PREVIEW_SESSION_TOKEN, type LocalizationSettings } from "./extension-stand-in-settings";
import { createSubscribableSignal, type WritableSubscribableSignal } from "./subscribable-signal";

/**
 * `shopify.storage` of both surfaces. Values go through JSON, so one that Shopify could not store fails here as well.
 * `storedValues` is what the buyer's browser already holds when the extension starts, such as a flag from an earlier visit.
 */
export function createExtensionStorage(storedValues: Readonly<Record<string, unknown>> = {}): Storage {
  const records = new Map<string, string>(Object.entries(storedValues).map(([key, value]) => [key, JSON.stringify(value)]));
  return {
    async read<T = unknown>(key: string): Promise<T | null> {
      const text = records.get(key);
      return text === undefined ? null : readStored<T>(text);
    },
    async write(key, data) {
      const text = JSON.stringify(data);
      if (text === undefined) throw new Error("A stored value must be JSON-serializable.");
      records.set(key, text);
    },
    async delete(key) {
      records.delete(key);
    },
  };
}

// The caller names the type it stored, as with Shopify's own `read<T>`. Nothing here can check it.
function readStored<T>(text: string): T {
  return JSON.parse(text);
}

/** A fixed string, never a real token. */
export function createSessionToken(): SessionToken {
  return { get: async () => PREVIEW_SESSION_TOKEN };
}

export function createCheckoutLocalization(signals: SignalFactory, localization: LocalizationSettings): Localization {
  return {
    currency: createSubscribableSignal(signals, { isoCode: localization.currencyCode }),
    timezone: createSubscribableSignal(signals, localization.timezone),
    language: createSubscribableSignal(signals, { isoCode: localization.language }),
    extensionLanguage: createSubscribableSignal(signals, { isoCode: localization.language }),
    country: createSubscribableSignal(signals, { isoCode: localization.country }),
    market: createSubscribableSignal(signals, localization.market),
  };
}

/** The shape of `shopify.extension` on both surfaces, typed on the target so each surface's `Extension<Target>` accepts it. */
export interface ExtensionMember<Target extends string> {
  apiVersion: typeof EXTENSION_API_VERSION;
  capabilities: WritableSubscribableSignal<Capability[]>;
  rendered: WritableSubscribableSignal<boolean>;
  scriptUrl: string;
  target: Target;
}

/** `shopify.extension`. The target follows the target that is running, which the session tells the stand-in. */
export function createExtensionMember<Target extends string>(signals: SignalFactory, capabilities: readonly Capability[], readTarget: () => Target): ExtensionMember<Target> {
  return {
    apiVersion: EXTENSION_API_VERSION,
    capabilities: createSubscribableSignal(signals, [...capabilities]),
    rendered: createSubscribableSignal(signals, true),
    scriptUrl: "",
    get target() {
      return readTarget();
    },
  };
}
