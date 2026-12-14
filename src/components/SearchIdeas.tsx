"use client";

// Brainstorming bubbles around the home page search: foods and restaurant names
// in Bangla, picked at random for the time of day and swapped one at a time.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Store } from "lucide-react";
import { banglaName } from "@/lib/banglaNames";
import { mealTime, type MealTime } from "@/lib/searchIdeas";
import type { Restaurant } from "@/lib/restaurants";
import { comparePlaces } from "@/lib/ranking";
import { useVisitorLocation } from "@/lib/visitorLocation";
import { trackAd } from "@/lib/ads";
import type { Coords } from "@/lib/geo";
import { useSponsored } from "./useSponsored";

type Bubble = { key: string; label: string; emoji: string | null; href: string; adId?: string };

const SPOTS = 12; // six down each side
const SWAP_MS = 2200;
// With a known location, restaurant names are drawn from this many of the best nearby.
const NEARBY_POOL = 30;
const SPONSORED_SPOT = 1;
// Every third bubble is a restaurant; the rest are things to eat.
const isPlaceSpot = (i: number) => i % 3 === 1;

const COLOURS = [
  "bg-brand-sunny text-secondary",
  "bg-white text-secondary",
  "bg-brand-coral text-white",
  "bg-brand-turquoise text-white",
  "bg-brand-purple text-white",
  "bg-white text-primary",
];

// Height, how far in from the edge (grows on wider screens) and tilt, per side.
const PLACES = [
  { top: "5%", inset: 0.04, tilt: -5 },
  { top: "21%", inset: 0.16, tilt: 4 },
  { top: "37%", inset: 0.02, tilt: -3 },
  { top: "53%", inset: 0.14, tilt: 5 },
  { top: "69%", inset: 0.05, tilt: -4 },
  { top: "85%", inset: 0.18, tilt: 3 },
];

function pool(time: MealTime, restaurants: Restaurant[], here: Coords | null): { foods: Bubble[]; places: Bubble[] } {
  const foods = time.ideas.map((i) => ({ key: i.bn, label: i.bn, emoji: i.emoji, href: `/explore?q=${encodeURIComponent(i.q)}` }));
  const ordered = here ? [...restaurants].sort(comparePlaces(here)) : restaurants;
  const named = ordered.flatMap((r) => {
    const label = r.area ? banglaName(r.name) : null;
    return label ? [{ key: r.id, label, emoji: null, href: `/restaurant/${r.id}`, fits: time.places.test(`${r.name} ${r.cuisine ?? ""}`) }] : [];
  });
  const fitting = named.filter((p) => p.fits);
  const places = fitting.length >= SPOTS ? fitting : named;
  return { foods, places: here ? places.slice(0, NEARBY_POOL) : places };
}

/** A random one that isn't on screen already. */
function draw(from: Bubble[], shown: Bubble[]): Bubble {
  const taken = new Set(shown.map((b) => b.label));
  const free = from.filter((b) => !taken.has(b.label));
  const list = free.length ? free : from;
  return list[Math.floor(Math.random() * list.length)];
}

export function useSearchIdeas(restaurants: Restaurant[]) {
  const [state, setState] = useState<{ time: MealTime; bubbles: Bubble[] } | null>(null);
  const reduceMotion = useReducedMotion();
  // Swapping stops while someone is aiming at a bubble.
  const held = useRef(false);
  const here = useVisitorLocation();
  const [ad] = useSponsored("restaurant_card");

  useEffect(() => {
    let last = -1;
    function fill() {
      const time = mealTime();
      const { foods, places } = pool(time, restaurants, here);
      const bubbles: Bubble[] = [];
      for (let i = 0; i < SPOTS; i++) bubbles.push(draw(isPlaceSpot(i) && places.length ? places : foods, bubbles));
      return { time, bubbles };
    }
    function swap() {
      if (held.current || document.hidden) return;
      setState((now) => {
        if (!now || now.time.key !== mealTime().key) return fill();
        let spot = Math.floor(Math.random() * SPOTS);
        if (spot === last) spot = (spot + 1) % SPOTS;
        last = spot;
        const { foods, places } = pool(now.time, restaurants, here);
        const bubbles = [...now.bubbles];
        bubbles[spot] = draw(isPlaceSpot(spot) && places.length ? places : foods, bubbles);
        return { time: now.time, bubbles };
      });
    }
    // Filled after mounting: the picks are random, so the server can't draw them.
    const first = setTimeout(() => setState(fill()));
    const timer = reduceMotion ? undefined : setInterval(swap, SWAP_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [restaurants, reduceMotion, here]);

  // A paid suggestion takes one restaurant spot and stays there, marked "Ad".
  const bubbles =
    ad?.place && state
      ? state.bubbles.map((b, i) =>
          i === SPONSORED_SPOT
            ? { key: ad.id, label: banglaName(ad.place!.name) ?? ad.place!.name, emoji: null, href: `/restaurant/${ad.place!.id}`, adId: ad.id }
            : b,
        )
      : state?.bubbles;

  return { time: state?.time, bubbles, held, reduceMotion };
}

export type SearchIdeasState = ReturnType<typeof useSearchIdeas>;

function Pill({ bubble, index, ideas, className }: { bubble: Bubble; index: number; ideas: SearchIdeasState; className: string }) {
  const { adId } = bubble;
  useEffect(() => {
    if (adId) trackAd(adId, "impression");
  }, [adId]);

  return (
    <motion.span
      key={bubble.key}
      initial={ideas.reduceMotion ? false : { opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 18 }}
      className="block"
    >
      <Link
        href={bubble.href}
        onClick={adId ? () => trackAd(adId, "click") : undefined}
        lang="bn"
        className={`pointer-events-auto flex items-center gap-1.5 rounded-full font-bold shadow-lg ring-2 ring-white transition-transform hover:scale-110 ${COLOURS[index % COLOURS.length]} ${className}`}
      >
        {bubble.emoji ? <span aria-hidden="true">{bubble.emoji}</span> : <Store aria-hidden="true" className="h-[1em] w-[1em] shrink-0" />}
        <span className="truncate">{bubble.label}</span>
        {adId && (
          <span lang="en" className="shrink-0 rounded bg-black/55 px-1 text-[10px] font-bold uppercase leading-4 text-white">
            Ad
          </span>
        )}
      </Link>
    </motion.span>
  );
}

const hold = (ideas: SearchIdeasState) => ({
  onPointerEnter: () => (ideas.held.current = true),
  onPointerLeave: () => (ideas.held.current = false),
  onFocus: () => (ideas.held.current = true),
  onBlur: () => (ideas.held.current = false),
});

/** Down both sides on computers. */
export function IdeaSides({ ideas }: { ideas: SearchIdeasState }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block">
      {ideas.bubbles?.map((bubble, i) => {
        const side = i < SPOTS / 2 ? "left" : "right";
        const { top, inset, tilt } = PLACES[i % PLACES.length];
        return (
          <div
            key={i}
            className="sc sc-bob absolute hover:[animation-play-state:paused]"
            style={{ top, [side]: `max(8px, calc((100vw - 1200px) * ${inset}))`, animationDelay: `${(i % 6) * 0.35}s` }}
            {...hold(ideas)}
          >
            <div style={{ transform: `rotate(${side === "left" ? tilt : -tilt}deg)` }}>
              <Pill bubble={bubble} index={i} ideas={ideas} className="max-w-[clamp(9rem,15vw,18rem)] px-3.5 py-2 text-[clamp(0.85rem,1.05vw,1.15rem)]" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The heading that says what the bubbles are; phones and tablets also get a few here. */
export function IdeaRow({ ideas, textShadow }: { ideas: SearchIdeasState; textShadow: string }) {
  return (
    // The height is held before the picks arrive, so nothing below jumps.
    <div className="min-h-[7.5rem] lg:min-h-6">
      {ideas.time && (
        <>
          <p lang="bn" className={`text-sm font-bold text-white ${textShadow}`}>
            {ideas.time.emoji} {ideas.time.title} — কী খাবেন? একটা বেছে নিন
          </p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2 lg:hidden" {...hold(ideas)}>
            {ideas.bubbles?.slice(0, 6).map((bubble, i) => (
              <Pill key={i} bubble={bubble} index={i} ideas={ideas} className="max-w-[11rem] px-3 py-1.5 text-sm" />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
