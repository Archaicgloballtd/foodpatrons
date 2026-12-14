"use client";

import { useEffect, useState } from "react";
import { getLiveAds, orderAds, type LiveAd } from "@/lib/ads";
import type { AdSlotKey } from "@/lib/adSlots";
import { useVisitorLocation } from "@/lib/visitorLocation";

/**
 * The paid ads to show in one spot right now. `among` keeps an ad relevant: it
 * is only offered when its restaurant is one of those ids.
 */
export function useSponsored(slot: AdSlotKey, { limit = 1, among }: { limit?: number; among?: Set<string> } = {}): LiveAd[] {
  const here = useVisitorLocation();
  const [ordered, setOrdered] = useState<LiveAd[]>([]);

  useEffect(() => {
    let cancelled = false;
    getLiveAds().then((ads) => {
      if (!cancelled) setOrdered(orderAds(ads, slot, here));
    });
    return () => {
      cancelled = true;
    };
  }, [slot, here]);

  const relevant = among ? ordered.filter((ad) => ad.place && among.has(ad.place.id)) : ordered;
  return relevant.slice(0, limit);
}
