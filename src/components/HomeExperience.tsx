"use client";

import { useState } from "react";
import Hero from "./Hero";
import MakeFoodFriends from "./MakeFoodFriends";
import StatsStrip from "./StatsStrip";
import HomeDiscover from "./HomeDiscover";
import PopupAd from "./PopupAd";
import AdSlotList from "./AdSlotList";
import NearYou from "./NearYou";
import type { Restaurant } from "@/lib/restaurants";
import type { Coords } from "@/lib/geo";

export default function HomeExperience({ restaurants }: { restaurants: Restaurant[] }) {
  const [userLocation, setUserLocation] = useState<Coords | null>(null);

  return (
    <>
      <PopupAd />
      <Hero onLocationFound={setUserLocation} restaurants={restaurants} />
      <NearYou restaurants={restaurants} location={userLocation} onLocationFound={setUserLocation} />
      <AdSlotList slot="home_banner" className="w-full" wrapperClassName="mx-auto max-w-4xl px-4 py-6 sm:px-6" />
      <HomeDiscover restaurants={restaurants} />
      <MakeFoodFriends />
      <StatsStrip restaurants={restaurants} />
    </>
  );
}
