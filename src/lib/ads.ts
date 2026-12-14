// Paid placements. An ad is tied to a restaurant and takes its name, photo and
// page from the listing each time it is shown, so editing the listing updates
// the ad too, and hiding the listing takes the ad down.

import { supabase } from "@/lib/supabase";
import { SUGGESTION_RADIUS_KM, type AdSlotKey } from "@/lib/adSlots";
import { comparePlaces, kmFrom, type Rankable } from "@/lib/ranking";
import type { Coords } from "@/lib/geo";

export type LiveAd = {
  id: string;
  slot: string;
  title: string;
  subtitle: string | null;
  image: string | null;
  href: string | null;
  place: (Rankable & { id: string }) | null;
};

type Row = {
  id: string;
  slot: string;
  title: string;
  description: string | null;
  image_url: string | null;
  link_url: string | null;
  restaurant_id: string | null;
  start_date: string | null;
  end_date: string | null;
  restaurants: {
    id: string;
    name: string;
    area: string | null;
    cover_image_url: string | null;
    image_url: string | null;
    latitude: number | null;
    longitude: number | null;
    rating: number | null;
  } | null;
};

/** Today's date in Dhaka as YYYY-MM-DD, which is how ad dates are meant. */
export function dhakaDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
}

function toLiveAd(row: Row): LiveAd {
  const r = row.restaurants;
  const headline = row.title && row.title !== r?.name ? row.title : null;
  return {
    id: row.id,
    slot: row.slot,
    title: headline ?? r?.name ?? row.title,
    subtitle: row.description ?? (headline ? [r?.name, r?.area].filter(Boolean).join(" · ") : r?.area) ?? null,
    image: row.image_url || r?.cover_image_url || r?.image_url || null,
    href: row.link_url || (r ? `/restaurant/${r.id}` : null),
    place: r ? { id: r.id, name: r.name, rating: r.rating, latitude: r.latitude, longitude: r.longitude } : null,
  };
}

async function fetchLiveAds(): Promise<LiveAd[]> {
  const { data, error } = await supabase
    .from("ads")
    .select(
      "id, slot, title, description, image_url, link_url, restaurant_id, start_date, end_date, restaurants(id, name, area, cover_image_url, image_url, latitude, longitude, rating)",
    )
    // Staff and admins are allowed to read paused ads, so ask for live ones only.
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) return [];

  const today = dhakaDate();
  return ((data ?? []) as unknown as Row[])
    .filter((row) => (!row.start_date || row.start_date <= today) && (!row.end_date || row.end_date >= today))
    .filter((row) => !row.restaurant_id || row.restaurants)
    .map(toLiveAd);
}

let cached: { at: number; ads: Promise<LiveAd[]> } | null = null;

/** Shared by every ad spot on a page, and refreshed after a minute. */
export function getLiveAds(): Promise<LiveAd[]> {
  if (!cached || Date.now() - cached.at > 60_000) cached = { at: Date.now(), ads: fetchLiveAds() };
  return cached.ads;
}

/**
 * The ads for one spot, best first. Competing ads follow the same rule as
 * everything else (distance, then rating); equals take turns at random.
 */
export function orderAds(ads: LiveAd[], slot: AdSlotKey, here: Coords | null): LiveAd[] {
  let list = ads.filter((ad) => ad.slot === slot);
  if (slot === "restaurant_card" && here) {
    list = list.filter((ad) => {
      const km = ad.place ? kmFrom(here, ad.place) : null;
      return km !== null && km <= SUGGESTION_RADIUS_KM;
    });
  }
  const compare = comparePlaces(here);
  return list
    .map((ad) => ({ ad, turn: Math.random() }))
    .sort((a, b) => {
      const { place: x } = a.ad;
      const { place: y } = b.ad;
      if (!x || !y) return a.turn - b.turn;
      // Names are left out of the tie-break so the same one doesn't always win.
      return compare({ ...x, name: "" }, { ...y, name: "" }) || a.turn - b.turn;
    })
    .map(({ ad }) => ad);
}

const tracked = new Set<string>();

/** Views are counted once per page load; every click counts. */
export function trackAd(adId: string, eventType: "impression" | "click") {
  if (eventType === "impression") {
    if (tracked.has(adId)) return;
    tracked.add(adId);
  }
  fetch("/api/track-ad", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ adId, eventType }),
    keepalive: true,
  }).catch(() => {});
}
