import type { SignalFactory, StandInSignal } from "./signal";

export const STORAGE_MAX_ENTRIES = 100;
export const STORAGE_MAX_KEY_BYTES = 1024;
export const STORAGE_MAX_VALUE_BYTES = 1024 * 1024;

export type StorageErrorCode = "RecordsCount" | "RecordSize" | "KeyType" | "KeySize";

/** Named and shaped like the package's `StorageError`. The preview does not import its class, so an extension checks `error.code`. */
export class PreviewStorageError extends Error {
  readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string) {
    super(message);
    this.name = "StorageError";
    this.code = code;
  }
}

/** `shopify.storage`. The package types it with generics over the stored keys, which a preview cannot know, so this is the plain shape. */
export interface PreviewStorage {
  current: Record<string, StandInSignal<unknown>>;
  set(key: unknown, value: unknown): Promise<void>;
  get(key: unknown): Promise<unknown>;
  delete(key: unknown): Promise<boolean>;
  clear(): Promise<void>;
  entries(): Promise<[string, unknown][]>;
}

function countBytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

function serialise(value: unknown): string {
  const text = JSON.stringify(value);
  if (text === undefined) throw new PreviewStorageError("RecordSize", "A stored value must be JSON-serializable.");
  return text;
}

/** In-memory storage with the limits Shopify documents: 100 entries, a key of about 1 KB, a value of about 1 MB. */
export function createStorageStandIn(signals: SignalFactory): PreviewStorage {
  const records = new Map<string, string>();
  const keySignals = new Map<string, StandInSignal<unknown>>();

  function readSignal(key: string): StandInSignal<unknown> {
    const existing = keySignals.get(key);
    if (existing) return existing;
    const stored = records.get(key);
    const created = signals.create<unknown>(stored === undefined ? undefined : JSON.parse(stored));
    keySignals.set(key, created);
    return created;
  }

  function publish(key: string, value: unknown): void {
    const signal = keySignals.get(key);
    if (signal) signal.value = value;
  }

  const current = new Proxy<Record<string, StandInSignal<unknown>>>(
    {},
    { get: (_target, key) => (typeof key === "string" ? readSignal(key) : undefined) },
  );

  return {
    current,
    async set(key, value) {
      if (typeof key !== "string") throw new PreviewStorageError("KeyType", "A storage key must be a string.");
      if (countBytes(key) > STORAGE_MAX_KEY_BYTES) throw new PreviewStorageError("KeySize", `A storage key can be at most ${STORAGE_MAX_KEY_BYTES} bytes.`);
      const text = serialise(value);
      if (countBytes(text) > STORAGE_MAX_VALUE_BYTES) throw new PreviewStorageError("RecordSize", `A stored value can be at most ${STORAGE_MAX_VALUE_BYTES} bytes.`);
      if (!records.has(key) && records.size >= STORAGE_MAX_ENTRIES) throw new PreviewStorageError("RecordsCount", `Storage holds at most ${STORAGE_MAX_ENTRIES} entries.`);
      records.set(key, text);
      publish(key, JSON.parse(text));
    },
    async get(key) {
      const text = typeof key === "string" ? records.get(key) : undefined;
      return text === undefined ? undefined : JSON.parse(text);
    },
    async delete(key) {
      if (typeof key !== "string" || !records.delete(key)) return false;
      publish(key, undefined);
      return true;
    },
    async clear() {
      const keys = [...records.keys()];
      records.clear();
      for (const key of keys) publish(key, undefined);
    },
    async entries() {
      return [...records].map(([key, text]) => [key, JSON.parse(text)]);
    },
  };
}
