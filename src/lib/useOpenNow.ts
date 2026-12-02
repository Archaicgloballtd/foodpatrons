"use client";

import { useSyncExternalStore } from "react";
import { openNow } from "./openingHours";

const noSubscription = () => () => {};

/** openNow for rendering: unknown on the server, so cached pages never show a stale answer. */
export function useOpenNow(restaurant: { opening_hours: string | null; is_open: boolean }): boolean | null {
  return useSyncExternalStore(
    noSubscription,
    () => openNow(restaurant.opening_hours, restaurant.is_open),
    () => null,
  );
}
