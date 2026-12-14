import type { CartLineItemApi, ConnectivityApiContent, DeviceApiContent, ExtensionApiContent, LocaleApiContent, ScannerApiContent, SessionApiContent, Session } from "@shopify/ui-extensions/point-of-sale";

import { findPosTarget } from "@/lib/polish/check-pos/pos-targets";

import { createCartStandIn } from "./cart-stand-in";
import { createSignalFactory, type SignalFactory } from "./signal";
import { API_VERSION, PREVIEW_SESSION_TOKEN, type StandInHostEvents, type StandInSettings } from "./stand-in-settings";
import { createStorageStandIn } from "./storage-stand-in";
import { createI18nStandIn } from "./translate-stand-in";

const PREVIEW_STAFF_ID = 1;

const DEFAULT_SESSION: Session = {
  shopId: 1,
  userId: PREVIEW_STAFF_ID,
  shopDomain: "preview-shop.myshopify.com",
  locationId: 1,
  currency: "USD",
  posVersion: "10.19.0",
};

const DEVICE_NAMES: Record<StandInSettings["device"], string> = { ipad: "Preview iPad", iphone: "Preview iPhone" };

function requireContext<T>(value: T | undefined, apiName: string): T {
  if (value === undefined) throw new Error(`shopify.${apiName} is not given to this scenario's target. Set it in the scenario's context.`);
  return value;
}

function createSessionStandIn(settings: StandInSettings, createSignal: SignalFactory["create"]): SessionApiContent {
  return {
    currentSession: { ...DEFAULT_SESSION, ...settings.session },
    staffMember: createSignal({ id: PREVIEW_STAFF_ID }),
    // A fixed string, never a real token.
    getSessionToken: async () => PREVIEW_SESSION_TOKEN,
    deviceId: 1,
  };
}

function createScannerStandIn(createSignal: SignalFactory["create"]): ScannerApiContent {
  return {
    scannerData: { current: createSignal({}) },
    sources: { current: createSignal([]) },
    showCameraScanner: () => {},
    hideCameraScanner: () => {},
  };
}

const NOT_API_MEMBERS: ReadonlySet<string> = new Set(["then", "toJSON"]);

/** Reading an API the preview does not have throws and names it, so a template that needs it fails in the preview. */
function failOnMissingApi<T extends object>(shopify: T): T {
  return new Proxy(shopify, {
    get(target, key, receiver) {
      if (typeof key === "string" && !NOT_API_MEMBERS.has(key) && !(key in target)) {
        throw new Error(`shopify.${key} is not drawn by the Polish preview. Check it on a device.`);
      }
      return Reflect.get(target, key, receiver);
    },
  });
}

function buildShopifyObject(settings: StandInSettings, hostEvents: StandInHostEvents, signals: SignalFactory, readTarget: () => string) {
  const createSignal: SignalFactory["create"] = (initial) => signals.create(initial);
  const extension: ExtensionApiContent<string> = {
    apiVersion: API_VERSION,
    get target() {
      return readTarget();
    },
  };
  const locale: LocaleApiContent = { current: createSignal("en-US") };
  const connectivity: ConnectivityApiContent = { current: createSignal({ internetConnected: settings.connectivity }) };
  const device: DeviceApiContent = {
    name: DEVICE_NAMES[settings.device],
    registerName: "Register 1",
    getDeviceId: async () => "preview-device",
    isTablet: async () => settings.device === "ipad",
  };
  const scanner = createScannerStandIn(createSignal);

  return {
    cart: createCartStandIn(signals, settings.cart, settings.catalogue, settings.cartCalls, settings.lookupVariant),
    storage: createStorageStandIn(signals),
    session: createSessionStandIn(settings, createSignal),
    action: { presentModal: () => hostEvents.presentModal() },
    toast: { show: (message: string) => hostEvents.showToast(message) },
    i18n: createI18nStandIn(settings.translations),
    extension,
    locale,
    connectivity,
    device,
    get scanner() {
      if (findPosTarget(readTarget())?.kind !== "modal") throw new Error("shopify.scanner is only available on a modal target.");
      return scanner;
    },
    get customer() {
      return requireContext(settings.context.customer, "customer");
    },
    get order() {
      return requireContext(settings.context.order, "order");
    },
    get draftOrder() {
      return requireContext(settings.context.draftOrder, "draftOrder");
    },
    get product() {
      return requireContext(settings.context.product, "product");
    },
    get cartLineItem(): CartLineItemApi["cartLineItem"] {
      return requireContext(settings.context.cartLineItem, "cartLineItem");
    },
    setSignals: (signalClass: unknown) => signals.adoptSignalClass(signalClass),
  };
}

export type PreviewShopify = ReturnType<typeof buildShopifyObject>;

export interface ShopifyStandIn {
  /** Installed as `window.shopify`. */
  shopify: PreviewShopify;
  /** The host calls it before it runs a target, so `shopify.extension.target` and the modal-only APIs follow the target. */
  setTarget(target: string): void;
}

/**
 * Builds the `shopify` global of the 2026-10 POS APIs from settings. A method no phase-two template needs
 * throws and names itself. State (cart, storage) lives as long as the stand-in does, across targets.
 */
export function createShopifyStandIn(settings: StandInSettings, hostEvents: StandInHostEvents): ShopifyStandIn {
  let currentTarget = "";
  const shopify = buildShopifyObject(settings, hostEvents, createSignalFactory(), () => currentTarget);
  return {
    shopify: failOnMissingApi(shopify),
    setTarget(target) {
      currentTarget = target;
    },
  };
}
