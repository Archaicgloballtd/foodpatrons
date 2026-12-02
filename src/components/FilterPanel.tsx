"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Check, Clock, Gift, Mountain, Search, Star, X } from "lucide-react";
import { CUISINES } from "@/lib/cuisines";
import {
  BUDGETS,
  NO_FILTERS,
  countFilters,
  orderAreas,
  type Budget,
  type FacetCounts,
  type Filters,
} from "@/lib/filters";

const AREAS_SHOWN = 8;

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border px-5 py-5 last:border-b-0 sm:px-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-extrabold text-foreground">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Chip({
  on,
  disabled,
  onClick,
  children,
  count,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition-transform active:scale-95 ${
        on
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-white text-foreground hover:border-primary hover:bg-accent"
      } ${disabled ? "cursor-not-allowed opacity-40 hover:border-border hover:bg-white" : ""}`}
    >
      {children}
      {count !== undefined && <span className={`text-xs font-bold ${on ? "text-white/85" : "text-muted-foreground"}`}>{count}</span>}
    </button>
  );
}

function Switch({
  on,
  disabled,
  onClick,
  icon: Icon,
  label,
  note,
  count,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: typeof Clock;
  label: string;
  note?: string;
  count: number;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors ${
        on ? "border-primary bg-accent" : "border-border bg-white hover:border-primary/60"
      } ${disabled ? "cursor-not-allowed opacity-45 hover:border-border" : ""}`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? "bg-primary text-white" : "bg-muted text-primary"}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-foreground">
          {label} <span className="font-semibold text-muted-foreground">· {count}</span>
        </span>
        {note && <span className="block text-xs text-muted-foreground">{note}</span>}
      </span>
      <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-primary" : "bg-border"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/**
 * The full filter panel: cuisine, location, budget and a few switches. Every
 * number is how many places that choice would show with your other filters on.
 */
export default function FilterPanel({
  filters,
  onChange,
  counts,
  resultCount,
  totalPlaces,
  onClose,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
  counts: FacetCounts;
  resultCount: number;
  totalPlaces: number;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [areaQuery, setAreaQuery] = useState("");
  const [allAreas, setAllAreas] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the panel is portaled to document.body, which only exists in the browser
    setMounted(true);
  }, []);

  // Escape closes it; the page behind doesn't scroll while it's open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  useEffect(() => {
    if (mounted) panelRef.current?.focus();
  }, [mounted]);

  const areas = useMemo(() => orderAreas(counts.areas, filters.areas), [counts.areas, filters.areas]);
  const searching = areaQuery.trim().length > 0;
  const visibleAreas = useMemo(() => {
    const q = areaQuery.trim().toLowerCase();
    const list = q ? areas.filter((a) => a.label.toLowerCase().includes(q)) : areas;
    return q || allAreas ? list : list.slice(0, AREAS_SHOWN);
  }, [areas, areaQuery, allAreas]);

  const cities = [...counts.cities.entries()].sort((a, b) => b[1] - a[1]);
  const cuisines = [...CUISINES].sort((a, b) => (counts.cuisines.get(b.key) ?? 0) - (counts.cuisines.get(a.key) ?? 0));
  const active = countFilters(filters);

  if (!mounted) return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Filter restaurants"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-card shadow-2xl outline-none sm:max-h-[88vh] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-extrabold text-foreground">Filters</h2>
            <p className="text-xs text-muted-foreground">
              {active === 0 ? `All ${totalPlaces} restaurants` : `${active} filter${active === 1 ? "" : "s"} on`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain">
          <Section title="Cuisine" hint="Pick as many as you like">
            <div className="flex flex-wrap gap-2">
              {cuisines.map((c) => {
                const n = counts.cuisines.get(c.key) ?? 0;
                const on = filters.cuisines.includes(c.key);
                return (
                  <Chip key={c.key} on={on} disabled={n === 0 && !on} count={n} onClick={() => onChange({ ...filters, cuisines: toggle(filters.cuisines, c.key) })}>
                    <span aria-hidden="true">{c.emoji}</span>
                    {c.label}
                  </Chip>
                );
              })}
            </div>
          </Section>

          <Section title="Location">
            {cities.length > 1 && (
              <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="City">
                {cities.map(([city, n]) => (
                  <Chip key={city} on={filters.cities.includes(city)} count={n} onClick={() => onChange({ ...filters, cities: toggle(filters.cities, city) })}>
                    {city}
                  </Chip>
                ))}
              </div>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="Search areas, e.g. Gulshan"
                aria-label="Search areas"
                className="w-full rounded-full border border-border bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <ul className="mt-2 grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              {visibleAreas.map((a) => {
                const on = filters.areas.includes(a.label);
                return (
                  <li key={a.label} className={a.indent && !searching ? "pl-5" : ""}>
                    <label
                      className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm ${a.count === 0 && !on ? "cursor-not-allowed opacity-40" : "hover:bg-muted"}`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={a.count === 0 && !on}
                        onChange={() => onChange({ ...filters, areas: toggle(filters.areas, a.label) })}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-primary ${on ? "border-primary bg-primary text-white" : "border-border bg-white"}`}
                      >
                        {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-foreground">{a.label}</span>
                      <span className="text-xs font-semibold text-muted-foreground">{a.count}</span>
                    </label>
                  </li>
                );
              })}
              {visibleAreas.length === 0 && <li className="px-2 py-3 text-sm text-muted-foreground">No area matches “{areaQuery}”.</li>}
            </ul>
            {!searching && areas.length > AREAS_SHOWN && (
              <button type="button" onClick={() => setAllAreas((v) => !v)} className="mt-2 px-2 text-sm font-bold text-primary hover:underline">
                {allAreas ? "Show fewer areas" : `Show all ${areas.length} areas`}
              </button>
            )}
          </Section>

          <Section title="Budget" hint="Price band listed for the restaurant">
            <div className="grid grid-cols-3 gap-2">
              {BUDGETS.map((b) => {
                const n = counts.budgets.get(b.value) ?? 0;
                const on = filters.budgets.includes(b.value);
                return (
                  <button
                    key={b.value}
                    type="button"
                    aria-pressed={on}
                    disabled={n === 0 && !on}
                    onClick={() => onChange({ ...filters, budgets: toggle<Budget>(filters.budgets, b.value) })}
                    className={`rounded-2xl border-2 px-2 py-3 text-center transition-transform active:scale-95 ${
                      on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white hover:border-primary hover:bg-accent"
                    } ${n === 0 && !on ? "cursor-not-allowed opacity-40" : ""}`}
                  >
                    <span className="block text-xl font-extrabold tracking-wide">{b.value}</span>
                    <span className="block text-sm font-bold">{b.label}</span>
                    <span className={`block text-xs ${on ? "text-white/85" : "text-muted-foreground"}`}>{n} places</span>
                  </button>
                );
              })}
            </div>
            {counts.noPrice > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                {counts.noPrice} places have no price listed, so a budget filter leaves them out.
              </p>
            )}
          </Section>

          <Section title="More">
            <div className="grid gap-2 sm:grid-cols-2">
              <Switch
                on={filters.open}
                disabled={counts.open === 0 && !filters.open}
                icon={Clock}
                label="Open now"
                note="Only places that list their hours"
                count={counts.open}
                onClick={() => onChange({ ...filters, open: !filters.open })}
              />
              <Switch
                on={filters.offers}
                disabled={counts.offers === 0 && !filters.offers}
                icon={Gift}
                label="Has an offer"
                note={counts.offers === 0 && !filters.offers ? "No live offers right now" : "A live deal to claim"}
                count={counts.offers}
                onClick={() => onChange({ ...filters, offers: !filters.offers })}
              />
              <Switch
                on={filters.rooftop}
                disabled={counts.rooftop === 0 && !filters.rooftop}
                icon={Mountain}
                label="Rooftop"
                count={counts.rooftop}
                onClick={() => onChange({ ...filters, rooftop: !filters.rooftop })}
              />
              <Switch
                on={filters.rated}
                disabled={counts.rated === 0 && !filters.rated}
                icon={Star}
                label="Rated places only"
                note="Few places have a rating so far"
                count={counts.rated}
                onClick={() => onChange({ ...filters, rated: !filters.rated })}
              />
            </div>
          </Section>
        </div>

        <div className="flex items-center gap-3 border-t border-border bg-card px-5 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => onChange(NO_FILTERS)}
            disabled={active === 0}
            className="px-1 text-sm font-bold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-primary-foreground shadow-md hover:bg-primary/90"
          >
            {resultCount === 0 ? "No restaurants match" : `Show ${resultCount} restaurant${resultCount === 1 ? "" : "s"}`}
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
