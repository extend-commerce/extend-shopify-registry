const TILE_SIZE = 256;
const MAX_LATITUDE = 85.0511;
const HALF_TURN = 180;

export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

export interface PixelPoint {
  readonly x: number;
  readonly y: number;
}

function readWorldSize(zoom: number): number {
  return TILE_SIZE * 2 ** zoom;
}

/** A position in Web Mercator world pixels at a zoom level. The stand-in map uses it to place markers, and no map tile is drawn. */
export function projectToWorld(point: GeoPoint, zoom: number): PixelPoint {
  const latitude = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, point.latitude));
  const sine = Math.sin((latitude * Math.PI) / HALF_TURN);
  const size = readWorldSize(zoom);
  return {
    x: ((point.longitude + HALF_TURN) / (2 * HALF_TURN)) * size,
    y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * size,
  };
}

export function unprojectFromWorld(pixel: PixelPoint, zoom: number): GeoPoint {
  const size = readWorldSize(zoom);
  const longitude = (pixel.x / size) * 2 * HALF_TURN - HALF_TURN;
  const mercator = Math.PI - (2 * Math.PI * pixel.y) / size;
  return { latitude: (HALF_TURN / Math.PI) * Math.atan(Math.sinh(mercator)), longitude };
}

/** Where a point falls inside a view of `width` by `height` pixels that is centred on `center`, measured from the view's top left. */
export function readViewOffset(point: GeoPoint, center: GeoPoint, zoom: number, view: { readonly width: number; readonly height: number }): PixelPoint {
  const target = projectToWorld(point, zoom);
  const middle = projectToWorld(center, zoom);
  return { x: view.width / 2 + target.x - middle.x, y: view.height / 2 + target.y - middle.y };
}

/** The point under a pixel of the view, the inverse of `readViewOffset`. */
export function readPointAt(offset: PixelPoint, center: GeoPoint, zoom: number, view: { readonly width: number; readonly height: number }): GeoPoint {
  const middle = projectToWorld(center, zoom);
  return unprojectFromWorld({ x: middle.x + offset.x - view.width / 2, y: middle.y + offset.y - view.height / 2 }, zoom);
}
