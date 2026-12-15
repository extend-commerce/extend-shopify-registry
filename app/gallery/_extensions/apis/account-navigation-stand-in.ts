import type { Navigation, NavigationCurrentEntryChangeEvent, NavigationHistoryEntry } from "@shopify/ui-extensions/customer-account";

type EntryChangeListener = (event: NavigationCurrentEntryChangeEvent) => void;

function createEntry(index: number, url: string | null, state: unknown): NavigationHistoryEntry {
  return { key: `preview-entry-${index}`, url, getState: () => (state === undefined ? undefined : structuredClone(state)) };
}

/**
 * The global `navigation` of customer account extensions, typed as the package's `Navigation`. A full page starts
 * on an entry for its own URL. `navigate` records an entry, tells the extension's listeners, and tells the host,
 * which can say where the buyer would go. The preview opens no other page.
 */
export function createAccountNavigationStandIn(startUrl: string | null, onNavigate: (url: string) => void): Navigation {
  let entryCount = 0;
  let currentEntry = createEntry(entryCount, startUrl, undefined);
  const listeners = new Set<EntryChangeListener>();

  return {
    get currentEntry() {
      return currentEntry;
    },
    navigate(url, options) {
      const from = currentEntry;
      const navigationType = options?.history === "replace" ? "replace" : "push";
      entryCount += 1;
      currentEntry = createEntry(entryCount, url, options?.state);
      for (const listener of [...listeners]) listener({ navigationType, from });
      onNavigate(url);
    },
    updateCurrentEntry({ state }) {
      currentEntry = createEntry(entryCount, currentEntry.url, state);
    },
    addEventListener(_type, listener) {
      listeners.add(listener);
    },
    removeEventListener(_type, listener) {
      listeners.delete(listener);
    },
  };
}
