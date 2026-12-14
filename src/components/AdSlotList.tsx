"use client";

import type { AdSlotKey } from "@/lib/adSlots";
import AdSlot from "./AdSlot";
import { useSponsored } from "./useSponsored";

export default function AdSlotList({
  slot,
  limit = 1,
  among,
  className,
  wrapperClassName,
}: {
  slot: AdSlotKey;
  limit?: number;
  among?: Set<string>;
  className?: string;
  /** Spacing around the spot, added only when there is an ad to show. */
  wrapperClassName?: string;
}) {
  const ads = useSponsored(slot, { limit, among });
  if (ads.length === 0) return null;

  const cards = ads.map((ad) => <AdSlot key={ad.id} ad={ad} className={className} />);
  return wrapperClassName ? <div className={wrapperClassName}>{cards}</div> : <>{cards}</>;
}
