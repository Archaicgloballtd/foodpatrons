// The one rule for what comes first, used by every list on the site: how far a
// place is, then how well it is rated. Paid ads never go through here to move a
// place up; they only appear in their own spots, marked "Sponsored".

import { distanceKm } from "./restaurants";
import type { Coords } from "./geo";

export type Rankable = {
  name: string;
  rating: number | null;
  latitude: number | null;
  longitude: number | null;
  rough_pin?: boolean;
};

// Places in the same step count as equally near, so the rating decides between
// them. Without steps a few metres would always beat a much better rating.
const STEPS_KM = [0.5, 1, 2, 3, 5, 10];

/** Null when we don't know where the visitor or the place is. */
export function kmFrom(here: Coords | null | undefined, place: Rankable): number | null {
  if (!here || place.latitude === null || place.longitude === null || place.rough_pin) return null;
  return distanceKm(here, { lat: place.latitude, lng: place.longitude });
}

function step(km: number | null): number {
  if (km === null) return STEPS_KM.length + 1;
  const at = STEPS_KM.findIndex((limit) => km <= limit);
  return at < 0 ? STEPS_KM.length : at;
}

/** Nearer step first, then better rated, then nearer. With no location: rating, then A–Z. */
export function comparePlaces(here: Coords | null | undefined) {
  return (a: Rankable, b: Rankable): number => {
    const kmA = kmFrom(here, a);
    const kmB = kmFrom(here, b);
    return (
      step(kmA) - step(kmB) ||
      (b.rating ?? 0) - (a.rating ?? 0) ||
      (kmA ?? 0) - (kmB ?? 0) ||
      a.name.localeCompare(b.name)
    );
  };
}
