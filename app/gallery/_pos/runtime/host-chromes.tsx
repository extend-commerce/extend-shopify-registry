import type { Cart } from "@shopify/ui-extensions/point-of-sale";
import { createElement, type ReactNode, useEffect, useRef } from "react";

import type { PosDevice } from "../apis/stand-in-settings";
import { PAGE_CLOSE_EVENT } from "../elements/command-target";

const NATIVE_TILE_COUNT = 10;
const EXTENSION_TILE_POSITION = 3;
const PAGE_DOT_COUNT = 3;
const RAIL_ICONS = ["home", "order", "product", "person", "menu-horizontal"] as const;
const RAIL_FOOT_ICONS = ["drawer", "live", "lock"] as const;
const HOME_RAIL_ACTIVE = "home";
const ACTIVE_ICON_VARIANTS: Readonly<Record<string, string>> = { home: "home-filled", person: "person-filled" };
const DETAIL_RAIL_ACTIVE = "person";

type MountRef = (element: HTMLDivElement | null) => void;

// The icons are the preview's own `s-icon` element, so the chrome draws the same glyphs as the extension's icons.
function HostIcon({ type, size }: { type: string; size?: string }) {
  return createElement("s-icon", { type, size, "aria-hidden": "true" });
}

function NativeBars() {
  return (
    <>
      <div className="bar" />
      <div className="bar bar-short" />
    </>
  );
}

function NativeRail({ activeIcon }: { activeIcon: string }) {
  return (
    <nav className="rail" aria-hidden="true">
      <div className="rail-main">
        {RAIL_ICONS.map((icon) => (
          <span key={icon} className="rail-item" data-active={icon === activeIcon ? "" : undefined}>
            <HostIcon type={icon === activeIcon ? (ACTIVE_ICON_VARIANTS[icon] ?? icon) : icon} />
          </span>
        ))}
      </div>
      <div className="rail-foot">
        {RAIL_FOOT_ICONS.map((icon) => (
          <span key={icon} className="rail-button">
            <HostIcon type={icon} />
          </span>
        ))}
      </div>
    </nav>
  );
}

function NativeTabBar() {
  return (
    <nav className="tab-bar" aria-hidden="true">
      {RAIL_ICONS.map((icon) => (
        <HostIcon key={icon} type={icon} />
      ))}
    </nav>
  );
}

function describeItemCount(cart: Cart): string {
  const itemCount = cart.lineItems.reduce((count, lineItem) => count + lineItem.quantity, 0);
  if (itemCount === 0) return "Add items";
  return itemCount === 1 ? "1 item" : `${itemCount} items`;
}

function formatCartTotal(cart: Cart): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: cart.currency }).format(Number(cart.grandTotal));
}

// The cart arrives once the stand-ins run in the browser. Until then the total stays blank, so no wrong total shows.
function NativeCart({ cart }: { cart: Cart | null }) {
  return (
    <aside className="cart" aria-hidden="true">
      <div className="cart-header">
        <div>
          <div className="cart-title">New order</div>
          <div className="cart-subtitle">{cart ? describeItemCount(cart) : null}</div>
        </div>
        <div className="cart-header-icons">
          <HostIcon type="menu-horizontal" />
          <HostIcon type="delete" />
        </div>
      </div>
      <div className="cart-customer">
        <span className="glyph-box">
          <HostIcon type="person-add" />
        </span>
        <span>{cart?.customer ? "Customer added" : "Add customer"}</span>
      </div>
      <div className="cart-spacer" />
      <div className="checkout">
        <span>Checkout</span>
        <span data-testid="pos-cart-total">{cart ? formatCartTotal(cart) : null}</span>
      </div>
    </aside>
  );
}

/** The home screen: a navigation rail, a search bar, a grid of placeholder tiles with the extension's tile among them, page dots, and on an iPad the cart. */
export function HomeGridChrome({ device, cart, tileMountRef }: { device: PosDevice; cart: Cart | null; tileMountRef: MountRef | null }) {
  const cells: ReactNode[] = Array.from({ length: NATIVE_TILE_COUNT }, (_, index) => {
    if (index === EXTENSION_TILE_POSITION && tileMountRef) {
      return <div key="extension" className="extension-cell" ref={tileMountRef} data-testid="pos-tile-mount" />;
    }
    return (
      <div key={`native-${index}`} className="native-tile native" aria-hidden="true">
        <span className="native-tile-icon" />
        Native tile
      </div>
    );
  });
  return (
    <div className="home" data-device={device}>
      <NativeRail activeIcon={HOME_RAIL_ACTIVE} />
      <div className="home-main">
        <div className="search native" aria-hidden="true">
          <HostIcon type="search" />
          <span className="search-label">Native POS search</span>
          <HostIcon type="barcode" />
        </div>
        <div className="tile-grid">{cells}</div>
        <div className="page-dots" aria-hidden="true">
          {Array.from({ length: PAGE_DOT_COUNT }, (_, index) => (
            <span key={index} className="page-dot" data-current={index === 0 ? "" : undefined} />
          ))}
        </div>
      </div>
      <NativeCart cart={cart} />
      <NativeTabBar />
    </div>
  );
}

function ScreenHeader() {
  return (
    <div className="screen-header" aria-hidden="true">
      <HostIcon type="x" />
    </div>
  );
}

function ScreenActions({ menuItemMountRef }: { menuItemMountRef: MountRef | null }) {
  return (
    <div className="screen-actions">
      <div className="action-row" aria-hidden="true">
        <HostIcon type="plus" />
        Native action
      </div>
      <div className="action-row" aria-hidden="true">
        <HostIcon type="link" />
        Native action
      </div>
      {menuItemMountRef ? <div ref={menuItemMountRef} className="extension-row" data-testid="pos-menu-item-mount" /> : null}
    </div>
  );
}

function ScreenBody({ blockMountRef, menuItemMountRef }: { blockMountRef: MountRef | null; menuItemMountRef: MountRef | null }) {
  return (
    <div className="screen-body">
      <div className="screen-content">
        <div className="native-block" aria-hidden="true">
          <NativeBars />
          <NativeBars />
        </div>
        {blockMountRef ? <div ref={blockMountRef} data-testid="pos-block-mount" /> : null}
      </div>
      <ScreenActions menuItemMountRef={menuItemMountRef} />
    </div>
  );
}

/** A native detail screen: a card over the dimmed app, with placeholder content on the left, where a block sits, and native action rows on the right, where a menu item sits. */
export function DetailScreenChrome({ device, blockMountRef, menuItemMountRef }: { device: PosDevice; blockMountRef: MountRef | null; menuItemMountRef: MountRef | null }) {
  return (
    <div className="detail" data-device={device}>
      <NativeRail activeIcon={DETAIL_RAIL_ACTIVE} />
      <div className="detail-scrim" aria-hidden="true" />
      <div className="detail-layer">
        <div className="detail-card">
          <ScreenHeader />
          <ScreenBody blockMountRef={blockMountRef} menuItemMountRef={menuItemMountRef} />
        </div>
      </div>
    </div>
  );
}

/** The screen after a sale: it fills the display, with a close row, the content and the actions in two columns, and the native Done button along the bottom. */
export function PostPurchaseScreenChrome({ device, blockMountRef, menuItemMountRef }: { device: PosDevice; blockMountRef: MountRef | null; menuItemMountRef: MountRef | null }) {
  return (
    <div className="post-screen" data-device={device}>
      <ScreenHeader />
      <ScreenBody blockMountRef={blockMountRef} menuItemMountRef={menuItemMountRef} />
      <div className="post-footer" aria-hidden="true">
        <div className="done-button">Done</div>
      </div>
    </div>
  );
}

/** The sheet a modal target draws in. The page it draws has its own header, and its close control reaches the sheet as an event. */
export function ModalSheetChrome({ device, mountRef, onClose }: { device: PosDevice; mountRef: MountRef; onClose: () => void }) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.addEventListener(PAGE_CLOSE_EVENT, onClose);
    return () => layer.removeEventListener(PAGE_CLOSE_EVENT, onClose);
  }, [onClose]);

  return (
    <div ref={layerRef} className="sheet-layer" data-device={device} data-testid="pos-modal-sheet">
      <div className="sheet">
        <div className="sheet-mount" ref={mountRef} />
      </div>
    </div>
  );
}
