export type Coords = { lat: number; lng: number; /** Metres, as reported by the device. */ accuracy?: number };

/**
 * Reads the visitor's location only if they have ALREADY allowed it, so just
 * opening a page never triggers a permission prompt. Also picks it up if they
 * allow it later from a button elsewhere on the page.
 */
export function watchGrantedLocation(onFound: (location: Coords) => void): () => void {
  if (!navigator.geolocation || !navigator.permissions?.query) return () => {};

  let cancelled = false;
  let status: PermissionStatus | undefined;

  function read() {
    if (cancelled || status?.state !== "granted") return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!cancelled)
          onFound({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy });
      },
      () => {},
      { timeout: 10000, maximumAge: 300000 },
    );
  }

  navigator.permissions
    .query({ name: "geolocation" })
    .then((result) => {
      if (cancelled) return;
      status = result;
      status.addEventListener("change", read);
      read();
    })
    .catch(() => {});

  return () => {
    cancelled = true;
    status?.removeEventListener("change", read);
  };
}

/**
 * Asks for the location on a page that is mainly a map. The browser shows its
 * prompt if it has never been answered; a "no" is left alone, with no error.
 */
export function askLocationQuietly(onFound: (location: Coords) => void): () => void {
  if (!navigator.geolocation) return () => {};
  let cancelled = false;
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (!cancelled)
        onFound({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy });
    },
    () => {},
    { timeout: 10000, maximumAge: 300000 },
  );
  return () => {
    cancelled = true;
  };
}

// This many places on one identical point means it's a stand-in (usually the
// centre of the area), not where any of them actually are.
const SHARED_POINT_LIMIT = 3;

/** Ids of places whose map pin is too rough to quote a distance from. */
export function roughPinIds(
  places: { id: string; latitude: number | null; longitude: number | null }[],
): Set<string> {
  const byPoint = new Map<string, string[]>();
  for (const place of places) {
    if (place.latitude == null || place.longitude == null) continue;
    const point = `${Number(place.latitude).toFixed(4)},${Number(place.longitude).toFixed(4)}`;
    const ids = byPoint.get(point);
    if (ids) ids.push(place.id);
    else byPoint.set(point, [place.id]);
  }
  return new Set([...byPoint.values()].filter((ids) => ids.length >= SHARED_POINT_LIMIT).flat());
}

export function formatDistance(km: number): string {
  if (km < 0.1) return "under 100 m";
  if (km < 1) return `${Math.round((km * 1000) / 50) * 50} m`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}
