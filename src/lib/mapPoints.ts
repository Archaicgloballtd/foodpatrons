// Framing and grouping of map pins. Pure maths, no map library needed.

type Point = { latitude: number; longitude: number };

const MAIN_GROUP_KM = 20;
const CELL_PIXELS = 64;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Rough distance in km, good enough for deciding what is in the same city. */
function roughKm(a: Point, b: Point): number {
  const north = (a.latitude - b.latitude) * 111;
  const east = (a.longitude - b.longitude) * 111 * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(north, east);
}

/** The places in the busiest city, so one far-off listing can't drag the view away. */
export function mainGroup<T extends Point>(places: T[]): T[] {
  if (places.length === 0) return places;
  const centre = { latitude: median(places.map((p) => p.latitude)), longitude: median(places.map((p) => p.longitude)) };
  const near = places.filter((p) => roughKm(p, centre) <= MAIN_GROUP_KM);
  // A middle point that lands between two cities has nothing near it.
  return near.length > 0 ? near : places.filter((p) => roughKm(p, places[0]) <= MAIN_GROUP_KM);
}

/**
 * The heart of a chosen area: places with exact pins where there are enough,
 * with the farthest few dropped so one straggler can't zoom the map out.
 */
export function coreGroup<T extends Point & { rough_pin?: boolean }>(places: T[]): T[] {
  const exact = places.filter((p) => !p.rough_pin);
  const usable = exact.length >= 3 ? exact : places;
  if (usable.length <= 4) return usable;
  const centre = { latitude: median(usable.map((p) => p.latitude)), longitude: median(usable.map((p) => p.longitude)) };
  return [...usable].sort((a, b) => roughKm(a, centre) - roughKm(b, centre)).slice(0, Math.ceil(usable.length * 0.85));
}

/** The nearest places to a point, closest first. */
export function nearestTo<T extends Point>(point: { lat: number; lng: number }, places: T[], count: number): T[] {
  const from = { latitude: point.lat, longitude: point.lng };
  return [...places].sort((a, b) => roughKm(a, from) - roughKm(b, from)).slice(0, count);
}

// Web Mercator, the projection the map tiles use.
function toPixels(point: Point, zoom: number) {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((point.latitude * Math.PI) / 180);
  return {
    x: ((point.longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

function fromPixels(x: number, y: number, zoom: number) {
  const size = 256 * 2 ** zoom;
  return {
    lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI,
    lng: (x / size) * 360 - 180,
  };
}

export type PinGroup<T> = { lat: number; lng: number; items: T[] };

/**
 * Below `splitZoom`, places that would overlap become one numbered group. From
 * `splitZoom` in, each is shown alone, and any on the very same spot are fanned
 * out in a ring so all of them can be clicked.
 */
export function clusterPoints<T extends Point>(places: T[], zoom: number, splitZoom: number): PinGroup<T>[] {
  const split = zoom >= splitZoom;
  const cells = new Map<string, T[]>();
  for (const place of places) {
    const { x, y } = toPixels(place, zoom);
    const key = split
      ? `${place.latitude.toFixed(4)},${place.longitude.toFixed(4)}`
      : `${Math.floor(x / CELL_PIXELS)},${Math.floor(y / CELL_PIXELS)}`;
    const cell = cells.get(key);
    if (cell) cell.push(place);
    else cells.set(key, [place]);
  }

  return [...cells.values()].flatMap((items) => {
    if (!split) {
      return [
        {
          lat: items.reduce((sum, p) => sum + p.latitude, 0) / items.length,
          lng: items.reduce((sum, p) => sum + p.longitude, 0) / items.length,
          items,
        },
      ];
    }
    if (items.length === 1) return [{ lat: items[0].latitude, lng: items[0].longitude, items }];
    const centre = toPixels(items[0], zoom);
    const radius = Math.max(34, items.length * 6);
    return items.map((item, i) => {
      const angle = (2 * Math.PI * i) / items.length;
      return {
        ...fromPixels(centre.x + radius * Math.cos(angle), centre.y + radius * Math.sin(angle), zoom),
        items: [item],
      };
    });
  });
}
