"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, MapPin, Signpost, type LucideIcon } from "lucide-react";
import type { AreaParts, Part } from "@/lib/areaParts";

const SIDE_ICONS: Record<string, LucideIcon> = {
  "north-side": ArrowUp,
  "south-side": ArrowDown,
  "east-side": ArrowRight,
  "west-side": ArrowLeft,
};

const ROW =
  "flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible";

function Choice({
  on,
  count,
  onClick,
  icon: Icon,
  big,
  children,
}: {
  on: boolean;
  count: number;
  onClick: () => void;
  icon?: LucideIcon;
  big?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={count === 0 && !on}
      aria-pressed={on}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border-2 font-bold transition-transform active:scale-95 ${
        big ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs"
      } ${
        on
          ? "border-white bg-white text-secondary shadow-lg"
          : "border-white/35 bg-white/10 text-white hover:border-white hover:bg-white/25"
      } ${count === 0 && !on ? "cursor-not-allowed opacity-40 hover:border-white/35 hover:bg-white/10" : ""}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
      <span className={`rounded-full px-1.5 text-[11px] ${on ? "bg-secondary text-white" : "bg-white/20"}`}>{count}</span>
    </button>
  );
}

/**
 * Shown when one area is chosen: quick buttons for its parts, sides and roads,
 * so people don't have to hunt around a map of the whole area.
 */
export default function AreaBreakdown<T extends { id: string }>({
  area,
  parts,
  results,
  zoneId,
  spotId,
  onZone,
  onSpot,
}: {
  area: string;
  parts: AreaParts<T>;
  /** What the other filters leave, before a zone or spot; the buttons count within these. */
  results: T[];
  zoneId: string | null;
  spotId: string | null;
  onZone: (id: string | null) => void;
  onSpot: (id: string | null) => void;
}) {
  const allowed = new Set(results.map((r) => r.id));
  const zone = parts.zones.find((z) => z.id === zoneId);
  const inZone = zone ? new Set(zone.items.map((r) => r.id)) : null;
  const countZone = (p: Part<T>) => p.items.filter((r) => allowed.has(r.id)).length;
  const countSpot = (p: Part<T>) => p.items.filter((r) => allowed.has(r.id) && (!inZone || inZone.has(r.id))).length;
  const zones = parts.zones.filter((p) => countZone(p) > 0 || p.id === zoneId);
  const sides = parts.sides.filter((p) => countSpot(p) > 0 || p.id === spotId);
  const roads = parts.roads.filter((p) => countSpot(p) > 0 || p.id === spotId);

  if (zones.length + sides.length + roads.length === 0) return null;

  const where = zone?.label ?? area;

  return (
    <section
      aria-label={`Narrow down ${area}`}
      className="mt-4 rounded-3xl bg-gradient-to-br from-secondary via-brand-purple to-fuchsia-600 p-4 text-white shadow-lg shadow-brand-purple/25 sm:p-5"
    >
      <h2 className="flex items-center gap-2 text-lg font-extrabold sm:text-xl">
        <MapPin className="h-5 w-5 text-brand-sunny" />
        Where in {area}?
      </h2>

      {zones.length > 0 && (
        <div className={`mt-3 ${ROW}`} role="group" aria-label={`Parts of ${area}`}>
          <Choice big on={!zoneId} count={results.length} onClick={() => onZone(null)}>
            All of {area}
          </Choice>
          {zones.map((p) => (
            <Choice big key={p.id} on={zoneId === p.id} count={countZone(p)} onClick={() => onZone(zoneId === p.id ? null : p.id)}>
              {p.label}
            </Choice>
          ))}
        </div>
      )}

      {sides.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-sunny">Which side of {where}</p>
          <div className={ROW} role="group" aria-label={`Sides of ${where}`}>
            {sides.map((p) => (
              <Choice key={p.id} icon={SIDE_ICONS[p.id]} on={spotId === p.id} count={countSpot(p)} onClick={() => onSpot(spotId === p.id ? null : p.id)}>
                {p.label.replace(" side", "")}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {roads.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-sunny">By road in {where}</p>
          <div className={ROW} role="group" aria-label={`Roads in ${where}`}>
            {roads.map((p) => (
              <Choice key={p.id} icon={Signpost} on={spotId === p.id} count={countSpot(p)} onClick={() => onSpot(spotId === p.id ? null : p.id)}>
                {p.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {sides.length > 0 && parts.unpinned > 0 && (
        <p className="mt-3 text-xs text-white/80">
          {`North, South, East and West use map pins. ${parts.unpinned} places in ${where} don’t have an exact pin yet, so they only appear under “All” and by road or part.`}
        </p>
      )}
    </section>
  );
}
