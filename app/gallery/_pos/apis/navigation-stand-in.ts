// The package declares the navigation types but does not export them, so they are restated from navigation-api.d.ts.
export interface PreviewNavigationEntry {
  key: string;
  url: string | null;
  getState(): unknown;
}

interface NavigationEventMap {
  currententrychange: Event & { from: PreviewNavigationEntry };
  navigatesuccess: Event;
}

export interface PreviewNavigation {
  currentEntry: PreviewNavigationEntry;
  navigate(url: string, options?: { state?: unknown }): Promise<void>;
  back(): void;
  addEventListener<K extends keyof NavigationEventMap>(type: K, listener: (event: NavigationEventMap[K]) => void): void;
  removeEventListener<K extends keyof NavigationEventMap>(type: K, listener: (event: NavigationEventMap[K]) => void): void;
}

const NATIVE_SCREEN_PREFIX = "shopify:point-of-sale/";

function createEntry(index: number, url: string | null, state: unknown): PreviewNavigationEntry {
  return { key: `preview-entry-${index}`, url, getState: () => (state === undefined ? undefined : structuredClone(state)) };
}

/**
 * The global `navigation` of a modal target. A stack of entries that starts with one entry whose url is `null`,
 * as Shopify's docs describe for an entry without a URL. Real POS runs each screen in its own sandbox. The
 * preview does not isolate module state, so `POS-NAV-06` stays a review rule.
 */
export function createNavigationStandIn(): PreviewNavigation {
  let entryCount = 0;
  const entries: PreviewNavigationEntry[] = [createEntry(entryCount, null, undefined)];
  const listeners: { [K in keyof NavigationEventMap]: Set<(event: NavigationEventMap[K]) => void> } = {
    currententrychange: new Set(),
    navigatesuccess: new Set(),
  };

  function announceChange(from: PreviewNavigationEntry): void {
    for (const listener of [...listeners.currententrychange]) listener(Object.assign(new Event("currententrychange"), { from }));
    for (const listener of [...listeners.navigatesuccess]) listener(new Event("navigatesuccess"));
  }

  return {
    get currentEntry(): PreviewNavigationEntry {
      return entries[entries.length - 1];
    },
    async navigate(url, options) {
      if (url.startsWith(NATIVE_SCREEN_PREFIX)) {
        throw new Error(`navigation.navigate("${url}") opens a native POS screen, which the Polish preview does not draw. Check it on a device.`);
      }
      const from = entries[entries.length - 1];
      entryCount += 1;
      entries.push(createEntry(entryCount, url, options?.state));
      announceChange(from);
    },
    back() {
      const from = entries.length > 1 ? entries.pop() : undefined;
      if (from) announceChange(from);
    },
    addEventListener(type, listener) {
      listeners[type].add(listener);
    },
    removeEventListener(type, listener) {
      listeners[type].delete(listener);
    },
  };
}
