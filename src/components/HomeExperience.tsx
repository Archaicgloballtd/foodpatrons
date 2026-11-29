"use client";

import { useState, type ReactNode } from "react";
import Hero from "./Hero";
import MakeFoodFriends from "./MakeFoodFriends";
import StatsStrip from "./StatsStrip";
import HomeDiscover from "./HomeDiscover";
import PopupAd from "./PopupAd";
import NearYou from "./NearYou";
import type { Restaurant } from "@/lib/restaurants";
import type { Coords } from "@/lib/geo";

export default function HomeExperience({
  restaurants,
  bannerAd,
}: {
  restaurants: Restaurant[];
  bannerAd?: ReactNode;
}) {
  const [userLocation, setUserLocation] = useState<Coords | null>(null);

  return (
    <>
      <PopupAd />
      <Hero onLocationFound={setUserLocation} restaurants={restaurants} />
      <NearYou restaurants={restaurants} location={userLocation} onLocationFound={setUserLocation} />
      {bannerAd && <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">{bannerAd}</div>}
      <HomeDiscover restaurants={restaurants} />
      <MakeFoodFriends />
      <StatsStrip restaurants={restaurants} />
    </>
  );
}
