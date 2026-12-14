"use client";

// One shared copy of the visitor's location for the parts of a page that only
// need it to order things. It never raises a permission prompt on its own.

import { useSyncExternalStore } from "react";
import { watchGrantedLocation, type Coords } from "./geo";

let current: Coords | null = null;
let stop: (() => void) | undefined;
const listeners = new Set<() => void>();

/** Call after the visitor shares their location from a button. */
export function shareLocation(location: Coords) {
  current = location;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  stop ??= watchGrantedLocation(shareLocation);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop?.();
      stop = undefined;
    }
  };
}

export function useVisitorLocation(): Coords | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
