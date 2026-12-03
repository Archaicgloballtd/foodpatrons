// Links out to Google Maps. Nothing is sent until the visitor taps one.

type Place = { name: string; address: string | null; area: string | null; latitude: number | null; longitude: number | null; rough_pin?: boolean };

/** Directions to a restaurant. Without a trustworthy pin, search by name and address instead. */
export function directionsLink(place: Place): string {
  if (place.latitude != null && place.longitude != null && !place.rough_pin) {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
  }
  const words = [place.name, place.address ?? place.area].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(words)}`;
}
