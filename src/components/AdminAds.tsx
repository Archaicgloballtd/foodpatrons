"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AD_SLOTS, SUGGESTION_RADIUS_KM, type AdSlotKey } from "@/lib/adSlots";
import { dhakaDate } from "@/lib/ads";

type AdminAd = {
  id: string;
  title: string;
  slot: string;
  active: boolean;
  start_date: string | null;
  end_date: string | null;
  restaurant_id: string | null;
  price_amount: number | null;
  currency: string;
  payment_status: "unpaid" | "pending_review" | "paid";
  requested_at: string | null;
  restaurants: { name: string; area: string | null; is_approved: boolean } | null;
  impressions: number;
  clicks: number;
};

type Place = {
  id: string;
  name: string;
  area: string | null;
  latitude: number | null;
  is_approved: boolean;
};

type AdInput = {
  place: string;
  slots: AdSlotKey[];
  headline: string;
  description: string;
  image_url: string;
  link_url: string;
  start_date: string;
  end_date: string;
  paid: boolean;
};

const emptyForm = (): AdInput => ({
  place: "",
  slots: ["restaurant_card"],
  headline: "",
  description: "",
  image_url: "",
  link_url: "",
  start_date: dhakaDate(),
  end_date: "",
  paid: false,
});

const INPUT = "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";
const PRIMARY = "rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60";
const SMALL = "shrink-0 rounded-full border border-border px-3 py-1 text-xs font-semibold text-foreground hover:bg-muted";

const slotLabel = (key: string) => AD_SLOTS.find((s) => s.key === key)?.label ?? key;

/** A month from the given day, for requests that are approved without dates. */
function monthAfter(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 30);
  return date.toISOString().slice(0, 10);
}

/** Why an ad is or isn't on the site right now. */
function status(ad: AdminAd): { label: string; live: boolean } {
  const today = dhakaDate();
  if (ad.restaurants && !ad.restaurants.is_approved) return { label: "Not showing: restaurant is hidden", live: false };
  if (!ad.active) return { label: "Paused", live: false };
  if (ad.end_date && ad.end_date < today) return { label: `Ended ${ad.end_date}`, live: false };
  if (ad.start_date && ad.start_date > today) return { label: `Starts ${ad.start_date}`, live: false };
  return { label: ad.end_date ? `Live until ${ad.end_date}` : "Live, no end date", live: true };
}

export default function AdminAds() {
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<AdInput>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const { data, error } = await supabase
        .from("ads")
        .select(
          "id, title, slot, active, start_date, end_date, restaurant_id, price_amount, currency, payment_status, requested_at, restaurants(name, area, is_approved)",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;

      const rows = (data ?? []) as unknown as Omit<AdminAd, "impressions" | "clicks">[];
      const counts = await Promise.all(
        rows.map(async (ad) => {
          const [impressions, clicks] = await Promise.all([
            supabase.from("ad_events").select("*", { count: "exact", head: true }).eq("ad_id", ad.id).eq("event_type", "impression"),
            supabase.from("ad_events").select("*", { count: "exact", head: true }).eq("ad_id", ad.id).eq("event_type", "click"),
          ]);
          return { impressions: impressions.count ?? 0, clicks: clicks.count ?? 0 };
        }),
      );

      setAds(rows.map((ad, i) => ({ ...ad, ...counts[i] })));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load ads.");
    } finally {
      setLoading(false);
    }
  }

  /** Every listing, a page at a time, for the restaurant picker. */
  async function loadPlaces() {
    const all: Place[] = [];
    for (let from = 0; ; from += 1000) {
      const { data } = await supabase
        .from("restaurants")
        .select("id, name, area, latitude, is_approved")
        .order("name")
        .range(from, from + 999);
      all.push(...((data ?? []) as Place[]));
      if (!data || data.length < 1000) break;
    }
    setPlaces(all);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    load();
    loadPlaces();
  }, []);

  /** Runs a change, then reloads; a refusal from the database is shown, not swallowed. */
  async function change(request: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await request;
    if (error) setError(error.message);
    else load();
  }

  const approve = (ad: AdminAd) => {
    const start = ad.start_date ?? dhakaDate();
    change(
      supabase
        .from("ads")
        .update({ payment_status: "paid", active: true, start_date: start, end_date: ad.end_date ?? monthAfter(start) })
        .eq("id", ad.id),
    );
  };

  function remove(ad: AdminAd, question: string) {
    if (window.confirm(question)) change(supabase.from("ads").delete().eq("id", ad.id));
  }

  // Listings can share a name, so each choice carries its area (and id if still the same).
  const names = new Map<string, Place>();
  for (const p of places) {
    let label = [p.name, p.area].filter(Boolean).join(" — ");
    if (names.has(label)) label = `${label} (${p.id.slice(0, 4)})`;
    names.set(label, p);
  }
  const chosen = names.get(form.place);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!chosen) return setError("Pick a restaurant from the list.");
    if (form.slots.length === 0) return setError("Tick at least one place to show the ad.");
    if (form.end_date && form.start_date && form.end_date < form.start_date) return setError("The end date is before the start date.");

    setSaving(true);
    setError("");
    const { error } = await supabase.from("ads").insert(
      form.slots.map((slot) => ({
        restaurant_id: chosen.id,
        slot,
        // Blank means "use whatever the listing says at the time".
        title: form.headline.trim(),
        description: form.description.trim() || null,
        image_url: form.image_url.trim() || null,
        link_url: form.link_url.trim() || null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        price_amount: AD_SLOTS.find((s) => s.key === slot)!.price,
        payment_status: form.paid ? "paid" : "unpaid",
        active: true,
      })),
    );
    setSaving(false);
    if (error) return setError(error.message);
    setForm(emptyForm());
    setShowForm(false);
    load();
  }

  const pending = ads.filter((ad) => ad.payment_status === "pending_review");
  const listed = ads.filter((ad) => ad.payment_status !== "pending_review");
  const monthly = form.slots.reduce((sum, key) => sum + AD_SLOTS.find((s) => s.key === key)!.price, 0);

  return (
    <div>
      <p className="mb-4 max-w-2xl text-sm text-muted-foreground">
        Ads are shown marked &quot;Sponsored&quot; in their own spots. They never move a restaurant up the normal lists,
        which are ordered by distance and rating. An ad uses the restaurant&apos;s current name, photo and page, and
        stops by itself after its end date.
      </p>

      {pending.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-2 text-sm font-bold text-foreground">Requests from restaurants ({pending.length})</h3>
          <div className="flex flex-col gap-2">
            {pending.map((ad) => (
              <div key={ad.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-yellow-300 bg-yellow-50 p-3 text-sm">
                <div>
                  <p className="font-semibold text-foreground">{ad.restaurants?.name ?? "Unknown restaurant"}</p>
                  <p className="text-xs text-muted-foreground">
                    {slotLabel(ad.slot)} · {ad.currency} {ad.price_amount?.toLocaleString() ?? "—"}/mo
                    {ad.requested_at && ` · requested ${new Date(ad.requested_at).toLocaleDateString()}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => approve(ad)}
                    className="rounded-full bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                  >
                    Paid: start for 30 days
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(ad, "Decline and remove this ad request?")}
                    className="rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setShowForm(!showForm);
          setError("");
        }}
        className={`mb-4 ${PRIMARY}`}
      >
        {showForm ? "Close form" : "+ Add advertisement"}
      </button>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            Restaurant
            <input
              list="ad-places"
              required
              value={form.place}
              onChange={(e) => {
                setForm({ ...form, place: e.target.value });
                setError("");
              }}
              placeholder={places.length ? "Start typing a name" : "Loading restaurants…"}
              className={INPUT}
            />
            <datalist id="ad-places">
              {[...names.keys()].map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>
            {chosen && !chosen.is_approved && (
              <span className="text-xs font-semibold text-destructive">This restaurant is hidden, so the ad will not show until you publish it.</span>
            )}
            {chosen && chosen.latitude === null && form.slots.includes("restaurant_card") && (
              <span className="text-xs font-semibold text-destructive">
                No map pin: the sponsored suggestion will only reach people who have not shared their location.
              </span>
            )}
          </label>

          <fieldset className="flex flex-col gap-2 sm:col-span-2">
            <legend className="mb-1 text-sm">Where to show it</legend>
            {AD_SLOTS.map((s) => (
              <label key={s.key} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={form.slots.includes(s.key)}
                  onChange={(e) =>
                    setForm({ ...form, slots: e.target.checked ? [...form.slots, s.key] : form.slots.filter((k) => k !== s.key) })
                  }
                />
                <span>
                  <span className="font-semibold">{s.label}</span> — ৳{s.price.toLocaleString()}/mo
                  <span className="block text-xs text-muted-foreground">{s.description}</span>
                </span>
              </label>
            ))}
            <p className="text-xs font-semibold text-foreground">Rate card total: ৳{monthly.toLocaleString()} a month</p>
          </fieldset>

          <Field label="Headline (blank = restaurant name)" value={form.headline} onChange={(v) => setForm({ ...form, headline: v })} />
          <Field label="Short line, e.g. an offer" value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
          <Field label="Image link (blank = restaurant's photo)" value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} />
          <Field label="Link (blank = restaurant's page)" value={form.link_url} onChange={(v) => setForm({ ...form, link_url: v })} />
          <Field label="Start date" type="date" value={form.start_date} onChange={(v) => setForm({ ...form, start_date: v })} />
          <Field label="End date (blank = until paused)" type="date" value={form.end_date} onChange={(v) => setForm({ ...form, end_date: v })} />

          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} />
            Payment received
          </label>

          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}

          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className={PRIMARY}>
              {saving ? "Saving…" : "Start ad"}
            </button>
            <p className="mt-2 text-xs text-muted-foreground">
              The sponsored suggestion reaches people within {SUGGESTION_RADIUS_KM} km when their location is known.
            </p>
          </div>
        </form>
      )}

      {!showForm && error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading ads…</p>
      ) : listed.length === 0 ? (
        <p className="text-sm text-muted-foreground">No ads yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {listed.map((ad) => {
            const { label, live } = status(ad);
            return (
              <li key={ad.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 text-sm">
                <div>
                  <p className="font-semibold">
                    {ad.restaurants?.name ?? ad.title}
                    <span className="font-normal text-muted-foreground"> · {slotLabel(ad.slot)}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span className={live ? "font-bold text-green-700" : "font-bold"}>{label}</span>
                    {" · "}
                    {ad.payment_status === "paid" ? "Paid" : "Not paid"}
                    {ad.price_amount != null && ` · ৳${Number(ad.price_amount).toLocaleString()}/mo`}
                    {` · ${ad.impressions} views, ${ad.clicks} clicks`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {ad.payment_status !== "paid" && (
                    <button type="button" className={SMALL} onClick={() => change(supabase.from("ads").update({ payment_status: "paid" }).eq("id", ad.id))}>
                      Mark paid
                    </button>
                  )}
                  <button type="button" className={SMALL} onClick={() => change(supabase.from("ads").update({ active: !ad.active }).eq("id", ad.id))}>
                    {ad.active ? "Pause" : "Resume"}
                  </button>
                  <button type="button" className={SMALL} onClick={() => remove(ad, "Remove this ad and its view counts?")}>
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT} />
    </label>
  );
}
