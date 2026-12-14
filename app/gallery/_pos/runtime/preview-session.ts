import type { Cart } from "@shopify/ui-extensions/point-of-sale";

import { findPosTarget } from "@/lib/polish/check-pos/pos-targets";

import { createFetchStandIn } from "../apis/fetch-stand-in";
import { createShopifyStandIn, type ShopifyStandIn } from "../apis/create-shopify-stand-in";
import { createNavigationStandIn, type PreviewNavigation } from "../apis/navigation-stand-in";
import type { StandInHostEvents } from "../apis/stand-in-settings";
import { PAGE_BACK_EVENT } from "../elements/command-target";
import type { PosScenarioTarget, ResolvedScenarioRun } from "../scenarios/pos-scenario";
import { HOST_BRIDGE_KEY, type PosHostBridge } from "./host-bridge";

export interface PreviewSessionOptions {
  /** The page's global object. The session puts the stand-ins on it and takes them off again in `dispose`. */
  scope: object;
  run: ResolvedScenarioRun;
  hostEvents: StandInHostEvents;
  /** Where the bundled target files are served, ending in a slash. */
  entryBaseUrl: string;
  loadModule(url: string): Promise<unknown>;
  /** Called when a screen drawn after a navigation fails. The first draw rejects from `runTarget` instead. */
  onRunError(error: unknown): void;
}

export interface PreviewSession {
  /** Draws a target file into `mount`. It rejects with the extension's own error, for example a stand-in method it needs and does not have. */
  runTarget(target: PosScenarioTarget, mount: Element): Promise<void>;
  /** Clears what a target drew into `mount` and stops listening for its navigation. */
  stopTarget(mount: Element): void;
  /** Runs `navigation.navigate()` as the running extension would, for a gallery state that starts on a later screen. */
  navigate(url: string, state: unknown): Promise<void>;
  /** Calls `listener` with the cart at once and after every change, so the host's own cart panel agrees with the extension. Returns the unsubscribe. */
  watchCart(listener: (cart: Cart) => void): () => void;
  dispose(): void;
}

/** The screens of one modal, bottom first. A screen that is pushed covers the one below, which stays alive as in POS. */
interface ScreenLayer {
  entryKey: string;
  element: HTMLElement;
}

export type RestoreGlobal = () => void;

export function installGlobal(scope: object, name: string, value: unknown): RestoreGlobal {
  const previous = Object.getOwnPropertyDescriptor(scope, name);
  Object.defineProperty(scope, name, { value, configurable: true, writable: true, enumerable: true });
  return () => {
    if (previous) Object.defineProperty(scope, name, previous);
    else Reflect.deleteProperty(scope, name);
  };
}

export function readEntryFunction(loaded: unknown, moduleName: string): () => unknown {
  const entry = typeof loaded === "object" && loaded !== null ? Reflect.get(loaded, "default") : undefined;
  if (typeof entry !== "function") throw new Error(`${moduleName} has no default export. A target file exports an async function that calls render().`);
  return () => entry();
}

/**
 * Runs the target files of one scenario. It installs the `shopify` stand-in, `navigation`, `fetch` and
 * `window.close`, and the bridge that lets the `preact` shim find the mount of the running target.
 */
export function createPreviewSession(options: PreviewSessionOptions): PreviewSession {
  const { scope, run, hostEvents } = options;
  const standIn: ShopifyStandIn = createShopifyStandIn(run.standIn, hostEvents);
  const unmounts = new Map<Element, () => void>();
  const stopListening = new Map<Element, () => void>();
  const layerStacks = new Map<Element, ScreenLayer[]>();
  // The latest draw of each mount. Stopping a mount removes its entry, so a bundle that finishes loading later is dropped.
  const pendingDraws = new Map<Element, symbol>();
  let activeMount: Element | undefined;
  let currentNavigation: PreviewNavigation | undefined;

  const bridge: PosHostBridge = {
    mountForBody() {
      if (!activeMount) throw new Error("render(..., document.body) ran with no target running.");
      return activeMount;
    },
    registerUnmount(container, unmount) {
      unmounts.set(container, unmount);
    },
  };

  const restores: RestoreGlobal[] = [
    installGlobal(scope, "shopify", standIn.shopify),
    installGlobal(scope, "fetch", createFetchStandIn(run.fetch)),
    installGlobal(scope, "close", () => hostEvents.closeModal()),
    installGlobal(scope, HOST_BRIDGE_KEY, bridge),
  ];
  let restoreNavigation: RestoreGlobal | undefined;

  function resetNavigation(): PreviewNavigation {
    restoreNavigation?.();
    const navigation = createNavigationStandIn();
    restoreNavigation = installGlobal(scope, "navigation", navigation);
    currentNavigation = navigation;
    return navigation;
  }

  async function drawTarget(target: PosScenarioTarget, mount: Element): Promise<void> {
    const draw = Symbol(target.module);
    pendingDraws.set(mount, draw);
    const loadedModule = await options.loadModule(`${options.entryBaseUrl}${target.module}.js`);
    if (pendingDraws.get(mount) !== draw) return;
    const entry = readEntryFunction(loadedModule, target.module);
    activeMount = mount;
    standIn.setTarget(target.target);
    await entry();
  }

  function createLayer(mount: Element, entryKey: string, canGoBack: boolean): ScreenLayer {
    const element = document.createElement("div");
    element.className = "screen-layer";
    element.toggleAttribute("data-can-go-back", canGoBack);
    mount.append(element);
    return { entryKey, element };
  }

  function setCovered(layer: ScreenLayer | undefined, isCovered: boolean): void {
    layer?.element.toggleAttribute("data-covered", isCovered);
    layer?.element.toggleAttribute("inert", isCovered);
  }

  function removeLayer(layer: ScreenLayer): void {
    unmounts.get(layer.element)?.();
    unmounts.delete(layer.element);
    pendingDraws.delete(layer.element);
    layer.element.remove();
  }

  function stopTarget(mount: Element): void {
    stopListening.get(mount)?.();
    stopListening.delete(mount);
    for (const layer of layerStacks.get(mount) ?? []) removeLayer(layer);
    layerStacks.delete(mount);
    unmounts.get(mount)?.();
    unmounts.delete(mount);
    pendingDraws.delete(mount);
  }

  // A modal target keeps one layer for each screen. A push draws the target again on top of the screen below, which
  // stays alive with its state, and back removes the top screen, as the performance page says POS does.
  async function runModalTarget(target: PosScenarioTarget, mount: Element, navigation: PreviewNavigation): Promise<void> {
    const layers = [createLayer(mount, navigation.currentEntry.key, false)];
    layerStacks.set(mount, layers);
    const follow = (): void => {
      const knownIndex = layers.findIndex((layer) => layer.entryKey === navigation.currentEntry.key);
      if (knownIndex >= 0) {
        for (const layer of layers.splice(knownIndex + 1)) removeLayer(layer);
        setCovered(layers[knownIndex], false);
        return;
      }
      setCovered(layers[layers.length - 1], true);
      const pushed = createLayer(mount, navigation.currentEntry.key, true);
      layers.push(pushed);
      drawTarget(target, pushed.element).catch(options.onRunError);
    };
    const goBack = (): void => navigation.back();
    navigation.addEventListener("currententrychange", follow);
    mount.addEventListener(PAGE_BACK_EVENT, goBack);
    stopListening.set(mount, () => {
      navigation.removeEventListener("currententrychange", follow);
      mount.removeEventListener(PAGE_BACK_EVENT, goBack);
    });
    await drawTarget(target, layers[0].element);
  }

  return {
    async runTarget(target, mount) {
      const navigation = resetNavigation();
      if (findPosTarget(target.target)?.kind === "modal") {
        await runModalTarget(target, mount, navigation);
        return;
      }
      await drawTarget(target, mount);
    },
    stopTarget,
    async navigate(url, state) {
      if (!currentNavigation) throw new Error("navigate() ran before a target started.");
      await currentNavigation.navigate(url, { state });
    },
    watchCart(listener) {
      return standIn.shopify.cart.current.subscribe(listener);
    },
    dispose() {
      for (const mount of new Set([...unmounts.keys(), ...stopListening.keys(), ...layerStacks.keys(), ...pendingDraws.keys()])) stopTarget(mount);
      restoreNavigation?.();
      for (const restore of restores.reverse()) restore();
    },
  };
}
