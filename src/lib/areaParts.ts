// Breaks a chosen area into smaller places to pick from: numbered parts,
// sectors and blocks; north/south/east/west; and busy roads. Everything comes
// from the listings' own addresses and map pins, so a choice is only offered
// when restaurants are actually there.
import { areaNames, inArea, normalize, type Searchable } from "./search";

export type PartItem = Searchable & { latitude: number | null; longitude: number | null; rough_pin?: boolean };

export type Part<T> = { id: string; label: string; items: T[] };

export type AreaParts<T> = {
  /** Numbered parts, sectors, blocks: "Gulshan 2", "Sector 7". */
  zones: Part<T>[];
  /** Halves of the area by map position. */
  sides: Part<T>[];
  roads: Part<T>[];
  /** Places left out of the sides because their map pin isn't exact. */
  unpinned: number;
};

const slug = (label: string) => normalize(label).replace(/ /g, "-");

const addressOf = (r: PartItem) => `${r.address ?? ""} | ${r.name}`.toLowerCase();

function hasExactPin(r: PartItem): boolean {
  return r.latitude != null && r.longitude != null && !r.rough_pin;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Collects places under every label that `find` reads from their address. */
function collect<T extends PartItem>(items: T[], find: (text: string) => string[], atLeast: (label: string) => number): Part<T>[] {
  const found = new Map<string, T[]>();
  for (const item of items) {
    for (const label of new Set(find(addressOf(item)))) {
      const list = found.get(label);
      if (list) list.push(item);
      else found.set(label, [item]);
    }
  }
  return [...found.entries()]
    .filter(([label, list]) => list.length >= atLeast(label))
    .map(([label, list]) => ({ id: slug(label), label, items: list }));
}

const byNumber = <T,>(a: Part<T>, b: Part<T>) => a.label.localeCompare(b.label, undefined, { numeric: true });

function zonesOf<T extends PartItem>(area: string, here: T[], all: T[]): Part<T>[] {
  const base = normalize(area);
  // Parts that are areas in their own right: "Gulshan 1", "Gulshan 2".
  const numbered = areaNames(all)
    .filter((name) => new RegExp(`^${base} \\d+$`).test(normalize(name)))
    .map((name) => ({ id: slug(name), label: name, items: here.filter((r) => inArea(r, name)) }))
    .filter((p) => p.items.length > 0);

  const taken = new Set(numbered.map((p) => p.id));
  const fromAddress = collect(
    here,
    (text) => [
      ...[...text.matchAll(/\bsector\s*[-#]?\s*(\d{1,2})\b/g)].map((m) => `Sector ${m[1]}`),
      ...[...text.matchAll(/\bblock\s*[-#]?\s*([a-m])\b/g)].map((m) => `Block ${m[1].toUpperCase()}`),
      ...(/\bdohs\b/.test(text) ? ["DOHS"] : []),
      // Mirpur's numbers are real neighbourhoods ("Mirpur 10"). Elsewhere
      // "Banani 11" in an address usually means a road.
      ...(base === "mirpur" ? [...text.matchAll(/\bmirpur\s*[-#]?\s*(\d{1,2})\b/g)].map((m) => `Mirpur ${m[1]}`) : []),
    ],
    () => 2,
  ).filter((p) => !taken.has(p.id));

  return [...numbered, ...fromAddress].sort(byNumber).filter((p) => p.items.length < here.length);
}

const NAMED_ROADS: [RegExp, string][] = [
  [/\bgulshan north avenue\b/, "Gulshan North Avenue"],
  [/\bgulshan south avenue\b|\bsouth avenue\b/, "South Avenue"],
  [/\bgulshan avenue\b/, "Gulshan Avenue"],
  [/\bsat ?masjid r(oa)?d\b/, "Satmasjid Road"],
  [/\bkemal ataturk\b/, "Kemal Ataturk Avenue"],
  [/\bsonargaon janapath\b/, "Sonargaon Janapath"],
  [/\brabindra sarani\b/, "Rabindra Sarani"],
  [/\btaltola\b/, "Taltola"],
];

function roadsOf<T extends PartItem>(here: T[]): Part<T>[] {
  const named = new Set(NAMED_ROADS.map(([, label]) => label));
  return collect(
    here,
    (text) => [
      ...NAMED_ROADS.filter(([pattern]) => pattern.test(text)).map(([, label]) => label),
      ...[...text.matchAll(/\broad\s*(?:no\.?\s*)?[-#]?\s*(\d{1,3}(?:\/[a-z])?)\b/g)].map((m) => `Road ${m[1].toUpperCase()}`),
    ],
    // A numbered road needs a few more places to be worth a button.
    (label) => (named.has(label) ? 3 : 4),
  )
    .sort((a, b) => b.items.length - a.items.length || byNumber(a, b))
    .slice(0, 8);
}

function sidesOf<T extends PartItem>(here: T[]): Part<T>[] {
  const pinned = here.filter(hasExactPin);
  if (pinned.length < 8) return [];
  const lat = median(pinned.map((r) => r.latitude!));
  const lng = median(pinned.map((r) => r.longitude!));
  const halves: [string, (r: T) => boolean, (r: T) => number][] = [
    ["North side", (r) => r.latitude! > lat, (r) => (r.latitude! - lat) * 111],
    ["South side", (r) => r.latitude! <= lat, (r) => (lat - r.latitude!) * 111],
    ["East side", (r) => r.longitude! > lng, (r) => (r.longitude! - lng) * 102],
    ["West side", (r) => r.longitude! <= lng, (r) => (lng - r.longitude!) * 102],
  ];
  return (
    halves
      .map(([label, test, kmOut]) => {
        const items = pinned.filter(test);
        return { id: slug(label), label, items, reach: Math.max(0, ...items.map(kmOut)) };
      })
      // A "side" only means something if the area stretches that way.
      .filter((p) => p.items.length >= 3 && p.reach >= 0.2)
      .map(({ id, label, items }) => ({ id, label, items }))
  );
}

/**
 * The ways to narrow `area`. With `zoneId` chosen, the sides and roads are
 * those of that zone, so "Gulshan 2" can be narrowed to its north side.
 */
export function breakDownArea<T extends PartItem>(area: string, all: T[], zoneId: string | null = null): AreaParts<T> {
  const here = all.filter((r) => inArea(r, area));
  const zones = zonesOf(area, here, all);
  const zone = zones.find((z) => z.id === zoneId);
  const within = zone ? zone.items : here;
  const sides = sidesOf(within);
  return { zones, sides, roads: roadsOf(within), unpinned: within.length - within.filter(hasExactPin).length };
}

/** The places left after the chosen zone and spot (a side or a road). */
export function narrow<T extends PartItem>(
  area: string,
  all: T[],
  results: T[],
  zoneId: string | null,
  spotId: string | null,
): T[] {
  if (!zoneId && !spotId) return results;
  const parts = breakDownArea(area, all, zoneId);
  const picks = [
    zoneId ? parts.zones.find((p) => p.id === zoneId) : undefined,
    spotId ? [...parts.sides, ...parts.roads].find((p) => p.id === spotId) : undefined,
  ];
  return picks.reduce((list, pick) => {
    if (!pick) return list;
    const ids = new Set(pick.items.map((r) => r.id));
    return list.filter((r) => ids.has(r.id));
  }, results);
}
