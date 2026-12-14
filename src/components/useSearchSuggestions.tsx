"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search, Star, Utensils, Wallet, type LucideIcon } from "lucide-react";
import { buildSuggestions, filterBySearch, type Searchable, type Suggestion } from "@/lib/search";
import { trackAd } from "@/lib/ads";
import { useVisitorLocation } from "@/lib/visitorLocation";
import { useSponsored } from "./useSponsored";

const ICONS: Record<string, { icon: LucideIcon; tone: string }> = {
  area: { icon: MapPin, tone: "bg-accent text-accent-foreground" },
  best: { icon: Star, tone: "bg-brand-sunny/25 text-amber-700" },
  food: { icon: Utensils, tone: "bg-brand-purple/12 text-brand-purple" },
  budget: { icon: Wallet, tone: "bg-brand-turquoise/12 text-brand-turquoise" },
  cuisine: { icon: Utensils, tone: "bg-brand-purple/12 text-brand-purple" },
  text: { icon: Search, tone: "bg-muted text-muted-foreground" },
  place: { icon: Utensils, tone: "bg-muted text-muted-foreground" },
};

/** Bolds the part of a suggestion that matches what has been typed. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="font-extrabold text-primary">{text.slice(at, at + q.length)}</span>
      {text.slice(at + q.length)}
    </>
  );
}

/**
 * The drop-down under a search box: areas, "best rated", food types and
 * restaurant names. Spread `inputProps` onto the input and place `dropdown`
 * inside a positioned wrapper around it. Works with arrows, Enter and Escape.
 */
export function useSearchSuggestions({
  query,
  restaurants,
  onSearch,
}: {
  query: string;
  restaurants: Searchable[];
  /** Run a suggested search. */
  onSearch: (query: string) => void;
}) {
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const here = useVisitorLocation();

  // A paid suggestion only appears when its restaurant matches what was typed.
  const matching = useMemo(
    () => new Set((query.trim() ? filterBySearch(restaurants, query) : restaurants).map((r) => r.id)),
    [restaurants, query],
  );
  const [ad] = useSponsored("restaurant_card", { among: matching });

  const organic = useMemo(() => (open ? buildSuggestions(restaurants, query, here) : []), [open, restaurants, query, here]);
  const suggestions: Suggestion[] =
    open && ad?.place
      ? [{ kind: "place", group: "Sponsored", id: ad.place.id, label: ad.place.name, detail: ad.title === ad.place.name ? "" : ad.title, adId: ad.id }, ...organic]
      : organic;
  const showing = open && suggestions.length > 0;
  const shownAd = showing ? suggestions[0].kind === "place" && suggestions[0].adId : undefined;

  useEffect(() => {
    if (shownAd) trackAd(shownAd, "impression");
  }, [shownAd]);

  function choose(suggestion: Suggestion) {
    setOpen(false);
    setActive(-1);
    (document.activeElement as HTMLElement | null)?.blur();
    if (suggestion.kind === "place" && suggestion.adId) trackAd(suggestion.adId, "click");
    if (suggestion.kind === "place") router.push(`/restaurant/${suggestion.id}`);
    else onSearch(suggestion.query);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && suggestions.length > 0) {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = active < 0 ? (step > 0 ? 0 : suggestions.length - 1) : (active + step + suggestions.length) % suggestions.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      if (showing && suggestions[active]) {
        e.preventDefault();
        choose(suggestions[active]);
      } else {
        setOpen(false);
      }
    }
  }

  const inputProps = {
    role: "combobox" as const,
    "aria-expanded": showing,
    "aria-controls": listId,
    "aria-autocomplete": "list" as const,
    "aria-activedescendant": showing && active >= 0 ? `${listId}-${active}` : undefined,
    autoComplete: "off",
    onKeyDown,
    onClick: () => setOpen(true),
    onInput: () => {
      setOpen(true);
      setActive(-1);
    },
  };

  const dropdown = showing ? (
    <div
      id={listId}
      role="listbox"
      aria-label="Search suggestions"
      className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-white py-1.5 text-left shadow-2xl shadow-secondary/25 sm:max-h-96"
    >
      {suggestions.map((s, i) => {
        const { icon: Icon, tone } = ICONS[s.kind === "place" ? "place" : s.icon];
        const newGroup = i === 0 || suggestions[i - 1].group !== s.group;
        // With nothing typed, cuisines are a wrap of tappable chips instead of a list.
        const chips = !query.trim() && s.group === "By cuisine";
        const chipsStart = chips && newGroup;
        return (
          <div key={s.kind === "place" ? (s.adId ?? s.id) : s.query} role="presentation" className={chips ? "inline-block" : undefined}>
            {newGroup && (
              <p
                className={`block px-4 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground ${
                  i > 0 ? "mt-1 border-t border-border" : ""
                }`}
              >
                {s.group}
              </p>
            )}
            {chips ? (
              <button
                id={`${listId}-${i}`}
                type="button"
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(s)}
                className={`mb-1.5 ml-2 mr-0.5 inline-flex items-center gap-1.5 rounded-full border-2 border-border px-3 py-1.5 text-sm font-bold transition-transform hover:border-primary hover:bg-accent active:scale-95 ${
                  i === active ? "border-primary bg-accent" : "bg-white"
                } ${chipsStart ? "ml-4" : ""}`}
              >
                <span aria-hidden="true">{s.kind === "search" ? s.emoji : null}</span>
                {s.label}
              </button>
            ) : (
              <button
                id={`${listId}-${i}`}
                type="button"
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                // Keeps the input focused, so the list is still there when the click lands.
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(s)}
                className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm ${i === active ? "bg-muted" : ""}`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone}`}>
                  {s.kind === "search" && s.emoji ? <span className="text-base">{s.emoji}</span> : <Icon className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-foreground">
                    <Highlight text={s.label} query={query} />
                  </span>
                  {s.detail && <span className="block truncate text-xs font-normal text-muted-foreground">{s.detail}</span>}
                </span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  ) : null;

  return {
    inputProps,
    dropdown,
    openSuggestions: () => setOpen(true),
    closeSuggestions: () => {
      setOpen(false);
      setActive(-1);
    },
  };
}
