import { type ReactNode, useEffect, useRef } from "react";

import type { PosDevice } from "../apis/stand-in-settings";
import { PAGE_CLOSE_EVENT } from "../elements/command-target";

const NATIVE_TILE_COUNT = 6;
const EXTENSION_TILE_POSITION = 3;
const RAIL_ITEM_COUNT = 5;

type MountRef = (element: HTMLDivElement | null) => void;

function NativeBars() {
  return (
    <>
      <div className="bar" />
      <div className="bar bar-short" />
    </>
  );
}

/** The home screen: a navigation rail, a search bar, a grid of placeholder tiles with the extension's tile among them, and the cart on an iPad. */
export function HomeGridChrome({ device, tileMountRef }: { device: PosDevice; tileMountRef: MountRef | null }) {
  const cells: ReactNode[] = Array.from({ length: NATIVE_TILE_COUNT }, (_, index) => {
    if (index === EXTENSION_TILE_POSITION && tileMountRef) {
      return <div key="extension" className="extension-cell" ref={tileMountRef} data-testid="pos-tile-mount" />;
    }
    return (
      <div key={`native-${index}`} className="native-tile native" aria-hidden="true">
        Native tile
      </div>
    );
  });
  return (
    <div className="home" data-device={device}>
      <nav className="rail" aria-hidden="true">
        {Array.from({ length: RAIL_ITEM_COUNT }, (_, index) => (
          <span key={index} className="rail-item" />
        ))}
      </nav>
      <div className="home-main">
        <div className="search native" aria-hidden="true">
          Native POS search
        </div>
        <div className="tile-grid">{cells}</div>
      </div>
      <aside className="cart native" aria-hidden="true">
        <div>Native POS cart</div>
        <NativeBars />
      </aside>
    </div>
  );
}

/** A native detail screen: placeholder content on the left, where a block sits, and native action rows on the right, where a menu item sits. */
export function DetailScreenChrome({ device, blockMountRef, menuItemMountRef }: { device: PosDevice; blockMountRef: MountRef | null; menuItemMountRef: MountRef | null }) {
  return (
    <div className="detail" data-device={device}>
      <div className="detail-card">
        <div className="detail-header native" aria-hidden="true">
          Native POS detail screen
        </div>
        <div className="detail-body">
          <div className="detail-content">
            <div className="detail-placeholder" aria-hidden="true">
              <NativeBars />
              <NativeBars />
            </div>
            {blockMountRef ? <div ref={blockMountRef} data-testid="pos-block-mount" /> : null}
          </div>
          <div className="detail-actions">
            <div className="action-row native" aria-hidden="true">
              Native action
            </div>
            {menuItemMountRef ? <div ref={menuItemMountRef} className="extension-row" data-testid="pos-menu-item-mount" /> : null}
            <div className="action-row native" aria-hidden="true">
              Native action
            </div>
          </div>
        </div>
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
