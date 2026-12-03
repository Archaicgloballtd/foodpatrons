"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { openNow } from "@/lib/openingHours";
import { parsePosition } from "@/lib/parseCoords";
import { BUDGETS } from "@/lib/filters";
import DashboardMenu from "./DashboardMenu";
import PhotoManager from "./PhotoManager";

type Status = "pending" | "approved" | "rejected";

type Form = {
  name: string;
  cuisine: string;
  area: string;
  address: string;
  description: string;
  phone: string;
  whatsapp: string;
  email: string;
  opening_hours: string;
  price_range: string;
  latitude: string;
  longitude: string;
  tags: string[];
  is_featured: boolean;
  is_open: boolean;
  status: Status;
  commission_per_reservation: string;
};

const EMPTY: Form = {
  name: "",
  cuisine: "",
  area: "",
  address: "",
  description: "",
  phone: "",
  whatsapp: "",
  email: "",
  opening_hours: "",
  price_range: "",
  latitude: "",
  longitude: "",
  tags: [],
  is_featured: false,
  is_open: true,
  status: "approved",
  commission_per_reservation: "",
};

const TAGS = [
  { value: "rooftop", label: "Rooftop" },
  { value: "buffet", label: "Buffet" },
];

const FIELD = "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

type Row = Record<string, unknown>;

// Every field is read from the saved row, so saving can't wipe what the form
// didn't happen to show.
function toForm(row: Row): Form {
  const text = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  return {
    name: text(row.name),
    cuisine: text(row.cuisine),
    area: text(row.area),
    address: text(row.address),
    description: text(row.description),
    phone: text(row.phone),
    whatsapp: text(row.whatsapp),
    email: text(row.email),
    opening_hours: text(row.opening_hours),
    price_range: text(row.price_range),
    latitude: text(row.latitude),
    longitude: text(row.longitude),
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    is_featured: !!row.is_featured,
    is_open: row.is_open !== false,
    status: (row.status as Status) ?? "approved",
    commission_per_reservation: text(row.commission_per_reservation),
  };
}

function toPayload(f: Form) {
  const text = (v: string) => v.trim() || null;
  const number = (v: string) => (v.trim() === "" ? null : Number(v));
  return {
    name: f.name.trim(),
    cuisine: text(f.cuisine),
    area: text(f.area),
    address: text(f.address),
    description: text(f.description),
    phone: text(f.phone),
    whatsapp: text(f.whatsapp),
    email: text(f.email),
    opening_hours: text(f.opening_hours),
    price_range: text(f.price_range),
    latitude: number(f.latitude),
    longitude: number(f.longitude),
    tags: f.tags,
    is_featured: f.is_featured,
    is_open: f.is_open,
    status: f.status,
    is_approved: f.status === "approved",
    commission_per_reservation: number(f.commission_per_reservation),
  };
}

function slugify(name: string): string {
  return `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${Math.random().toString(36).slice(2, 8)}`;
}

const SECTIONS = [
  { key: "details", label: "Details" },
  { key: "photos", label: "Photos" },
  { key: "menu", label: "Menu" },
] as const;
type Section = (typeof SECTIONS)[number]["key"];

/** Everything about one restaurant: its details, photos and menu. */
export default function RestaurantEditor({
  restaurantId,
  areas,
  onBack,
}: {
  /** Null while adding a new one. */
  restaurantId: string | null;
  areas: string[];
  onBack: () => void;
}) {
  const [id, setId] = useState(restaurantId);
  const [form, setForm] = useState<Form>(EMPTY);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("details");
  const [loading, setLoading] = useState(!!restaurantId);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [mapText, setMapText] = useState("");
  const [mapNote, setMapNote] = useState("");

  useEffect(() => {
    if (!restaurantId) return;
    let active = true;
    supabase
      .from("restaurants")
      .select("*")
      .eq("id", restaurantId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          setLoadFailed(true);
          setError(error?.message ?? "That restaurant wasn't found.");
        } else {
          setForm(toForm(data));
          setCoverUrl((data.cover_image_url as string) || (data.image_url as string) || null);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [restaurantId]);

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    setSaved("");
  }

  function applyMapText(value: string) {
    setMapText(value);
    if (!value.trim()) return setMapNote("");
    const found = parsePosition(value);
    if (!found) {
      return setMapNote(
        /goo\.gl|maps\.app/.test(value)
          ? "Short share links don't contain the position. Open the link, then copy the long address from the browser."
          : "No position found in that. Paste the address bar link from Google Maps, or “23.7947, 90.4143”.",
      );
    }
    setForm((f) => ({ ...f, latitude: String(found.latitude), longitude: String(found.longitude) }));
    setDirty(true);
    setSaved("");
    setMapNote(`Position set to ${found.latitude}, ${found.longitude}. Save to keep it.`);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved("");
    const payload = toPayload(form);
    if (!payload.name) return setError("Give the restaurant a name.");
    if ((payload.latitude === null) !== (payload.longitude === null) || Number.isNaN(payload.latitude) || Number.isNaN(payload.longitude)) {
      return setError("Fill in both latitude and longitude, or leave both empty.");
    }
    setSaving(true);
    const query = id
      ? supabase.from("restaurants").update(payload).eq("id", id)
      : supabase.from("restaurants").insert({ ...payload, slug: slugify(payload.name) });
    const { data, error } = await query.select("id");
    setSaving(false);
    if (error) return setError(error.message);
    // The database refuses quietly when the account isn't allowed to write.
    if (!data?.length) return setError("Nothing was saved. Please sign out, sign in as an admin and try again.");
    setId(data[0].id as string);
    setDirty(false);
    setSaved(id ? "Saved." : "Restaurant added. You can now add photos and a menu.");
  }

  function back() {
    if (dirty && !window.confirm("You have changes that aren't saved. Leave anyway?")) return;
    onBack();
  }

  const hoursState = form.opening_hours.trim() ? openNow(form.opening_hours, true) : undefined;
  const known = BUDGETS.some((b) => b.value === form.price_range) || !form.price_range;

  const input = (key: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input {...props} value={form[key] as string} onChange={(e) => set(key, e.target.value as never)} className={`${FIELD} font-normal`} />
    </label>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={back} className="flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" />
          All restaurants
        </button>
        {id && (
          <Link href={`/restaurant/${id}`} target="_blank" className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
            View page
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <h2 className="mt-3 text-xl font-extrabold">{form.name || (id ? "Restaurant" : "New restaurant")}</h2>

      <div className="mt-3 flex gap-2 border-b border-border" role="tablist">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={section === s.key}
            disabled={s.key !== "details" && !id}
            onClick={() => setSection(s.key)}
            className={`px-4 py-2 text-sm font-bold disabled:opacity-40 ${section === s.key ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {!id && <p className="mt-2 text-xs text-muted-foreground">Save the details first, then add photos and a menu.</p>}

      <div className="mt-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : loadFailed ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : section === "photos" && id ? (
          <PhotoManager restaurantId={id} coverUrl={coverUrl} onCoverChange={setCoverUrl} />
        ) : section === "menu" && id ? (
          <DashboardMenu restaurantId={id} />
        ) : (
          <form onSubmit={save} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {input("name", "Name", { required: true })}
            {input("cuisine", "Cuisine", { placeholder: "e.g. Thai / Chinese" })}
            {input("area", "Area", { list: "editor-areas", placeholder: "e.g. Gulshan 2" })}
            <datalist id="editor-areas">
              {areas.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
            {input("address", "Address")}
            <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">
              Description
              <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} className={`${FIELD} font-normal`} />
            </label>
            {input("phone", "Phone", { type: "tel" })}
            {input("whatsapp", "WhatsApp", { type: "tel" })}
            {input("email", "Email", { type: "email" })}
            <label className="flex flex-col gap-1 text-sm font-medium">
              Price band
              <select value={form.price_range} onChange={(e) => set("price_range", e.target.value)} className={`${FIELD} font-normal`}>
                <option value="">Not listed</option>
                {BUDGETS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.value} {b.label}
                  </option>
                ))}
                {!known && <option value={form.price_range}>{form.price_range} (old value)</option>}
              </select>
            </label>
            <div className="flex flex-col gap-1 sm:col-span-2">
              {input("opening_hours", "Opening hours", { placeholder: "12:00 PM – 11:00 PM daily" })}
              {hoursState !== undefined && (
                <p className="text-xs text-muted-foreground">
                  {hoursState === null
                    ? "Shown as written, but the site can't work out “Open now” from it. Use the form “12:00 PM – 11:00 PM daily”."
                    : `The site reads this as ${hoursState ? "open" : "closed"} right now.`}
                </p>
              )}
            </div>

            <fieldset className="rounded-xl border border-border p-3 sm:col-span-2">
              <legend className="px-1 text-sm font-bold">Map position</legend>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Paste a Google Maps link
                <input value={mapText} onChange={(e) => applyMapText(e.target.value)} placeholder="https://www.google.com/maps/place/…" className={`${FIELD} font-normal`} />
              </label>
              {mapNote && (
                <p role="status" className="mt-1 text-xs text-muted-foreground">
                  {mapNote}
                </p>
              )}
              <div className="mt-2 grid grid-cols-2 gap-3">
                {input("latitude", "Latitude", { inputMode: "decimal" })}
                {input("longitude", "Longitude", { inputMode: "decimal" })}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm sm:col-span-2">
              {TAGS.map((t) => (
                <label key={t.value} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.tags.includes(t.value)}
                    onChange={(e) => set("tags", e.target.checked ? [...form.tags, t.value] : form.tags.filter((v) => v !== t.value))}
                  />
                  {t.label}
                </label>
              ))}
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.is_open} onChange={(e) => set("is_open", e.target.checked)} />
                Taking bookings
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />
                Featured
              </label>
            </div>

            <label className="flex flex-col gap-1 text-sm font-medium">
              Shown on the site?
              <select value={form.status} onChange={(e) => set("status", e.target.value as Status)} className={`${FIELD} font-normal`}>
                <option value="approved">Yes (approved)</option>
                <option value="pending">No, waiting for review</option>
                <option value="rejected">No, rejected</option>
              </select>
            </label>
            {input("commission_per_reservation", "Commission per fulfilled booking (BDT)", { type: "number", min: 0, step: "any" })}

            {error && (
              <p role="alert" className="text-sm text-destructive sm:col-span-2">
                {error}
              </p>
            )}
            {saved && (
              <p role="status" className="text-sm font-bold text-secondary sm:col-span-2">
                {saved}
              </p>
            )}
            <div className="sticky bottom-0 -mx-1 bg-background/95 px-1 py-3 sm:col-span-2">
              <button type="submit" disabled={saving} className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
                {saving ? "Saving…" : id ? "Save changes" : "Add restaurant"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
