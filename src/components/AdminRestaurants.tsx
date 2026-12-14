"use client";

import { fetchAll } from "@/lib/fetchAll";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import RestaurantEditor from "./RestaurantEditor";

type Row = {
  id: string;
  name: string;
  cuisine: string | null;
  area: string | null;
  address: string | null;
  latitude: number | null;
  cover_image_url: string | null;
  image_url: string | null;
  status: "pending" | "approved" | "rejected";
  is_approved: boolean;
  is_featured: boolean;
};

const PAGE = 50;

const VIEWS = [
  { key: "all", label: "All", test: () => true },
  { key: "review", label: "Waiting for review", test: (r: Row) => !r.is_approved },
  { key: "nophoto", label: "No own photo", test: (r: Row) => !r.cover_image_url && !r.image_url },
  { key: "missing", label: "Missing details", test: (r: Row) => !r.area || !r.cuisine || !r.address || r.latitude === null },
] as const;
type View = (typeof VIEWS)[number]["key"];

export default function AdminRestaurants() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("all");
  const [shown, setShown] = useState(PAGE);
  // undefined = the list; null = adding a new one; otherwise the one being edited.
  const [editing, setEditing] = useState<string | null | undefined>(undefined);

  const load = useCallback(async () => {
    const { data, error } = await fetchAll((from, to) =>
      supabase
        .from("restaurants")
        .select("id, name, cuisine, area, address, latitude, cover_image_url, image_url, status, is_approved, is_featured")
        .order("name")
        .order("id")
        .range(from, to),
    );
    if (error) setError(error.message);
    else {
      setRows(data as Row[]);
      setError("");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    load();
  }, [load]);

  const areas = useMemo(() => [...new Set(rows.map((r) => r.area).filter((a): a is string => !!a))].sort(), [rows]);

  const matching = useMemo(() => {
    const test = VIEWS.find((v) => v.key === view)!.test;
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      if (!test(r)) return false;
      const text = `${r.name} ${r.area ?? ""} ${r.cuisine ?? ""} ${r.address ?? ""}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [rows, view, query]);

  async function setStatus(row: Row, status: Row["status"]) {
    const { data, error } = await supabase
      .from("restaurants")
      .update({ status, is_approved: status === "approved" })
      .eq("id", row.id)
      .select("id");
    if (error || !data?.length) setError(error?.message ?? "Nothing changed. Please sign in as an admin and try again.");
    await load();
  }

  if (editing !== undefined) {
    return (
      <RestaurantEditor
        restaurantId={editing}
        areas={areas}
        onBack={() => {
          setEditing(undefined);
          load();
        }}
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-52 flex-1 items-center gap-2 rounded-full border border-border bg-white px-3 py-2 focus-within:border-primary">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
            placeholder="Find by name, area or cuisine"
            aria-label="Find a restaurant"
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <button type="button" onClick={() => setEditing(null)} className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
          + Add restaurant
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            aria-pressed={view === v.key}
            onClick={() => {
              setView(v.key);
              setShown(PAGE);
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${view === v.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white hover:bg-muted"}`}
          >
            {v.label} · {rows.filter(v.test).length}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">Loading restaurants…</p>
      ) : matching.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No restaurants match.</p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
          {matching.slice(0, shown).map((r) => {
            const photo = r.cover_image_url || r.image_url;
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-3 p-3">
                <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-[10px] text-muted-foreground">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail of the listing's picture
                    <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    "No photo"
                  )}
                </div>
                <div className="min-w-40 flex-1">
                  <p className="text-sm font-bold">
                    {r.name}
                    {r.is_featured && <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">Featured</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{[r.area, r.cuisine].filter(Boolean).join(" · ") || "No area or cuisine yet"}</p>
                </div>
                {!r.is_approved && (
                  <>
                    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                      Hidden{r.status === "rejected" ? " (rejected)" : ""}
                    </span>
                    <button type="button" onClick={() => setStatus(r, "approved")} className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground hover:opacity-90">
                      Show on site
                    </button>
                    {r.status !== "rejected" && (
                      <button type="button" onClick={() => setStatus(r, "rejected")} className="rounded-full px-2 py-1.5 text-xs font-bold text-muted-foreground hover:text-destructive">
                        Reject
                      </button>
                    )}
                  </>
                )}
                <button type="button" onClick={() => setEditing(r.id)} aria-label={`Edit ${r.name}`} className="rounded-full border-2 border-primary px-4 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground">
                  Edit
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {matching.length > shown && (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="rounded-full border border-border bg-white px-6 py-2 text-sm font-semibold hover:bg-muted">
            Show more ({matching.length - shown} left)
          </button>
        </div>
      )}
    </div>
  );
}
