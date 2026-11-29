"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/lib/auth";
import { AREA_MAX, AREA_SUGGESTIONS, BIO_MAX, FAVORITE_FOODS, type ProfileDetails } from "@/lib/profileDetails";

const FIELD = "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

// The form takes its starting values once. Saving a photo refreshes the account
// in the background, and that must not wipe what someone is halfway through typing.
export default function ProfileDetailsForm({
  userId,
  email,
  profile,
  details,
}: {
  userId: string;
  email: string;
  profile: Profile | null;
  details: ProfileDetails;
}) {
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [homeArea, setHomeArea] = useState(details.homeArea);
  const [bio, setBio] = useState(details.bio);
  const [foods, setFoods] = useState(details.favoriteFoods);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  function toggleFood(food: string) {
    setSaved(false);
    setFoods((current) => (current.includes(food) ? current.filter((f) => f !== food) : [...current, food]));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");

    // Name and phone are used by bookings and posts, so they stay in the profile table.
    const { data: rows, error: tableError } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim() || null, phone: phone.trim() || null })
      .eq("id", userId)
      .select("id");
    if (tableError || !rows?.length) {
      setSaving(false);
      setError(tableError?.message ?? "Your changes weren't saved. Please sign out, sign in and try again.");
      return;
    }

    const { error: detailsError } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
        home_area: homeArea.trim(),
        bio: bio.trim(),
        favorite_foods: foods,
      },
    });
    setSaving(false);
    if (detailsError) {
      setError(`Name and phone were saved, but the rest wasn't: ${detailsError.message}`);
      return;
    }
    setSaved(true);
  }

  return (
    <form onSubmit={handleSave} onChange={() => setSaved(false)} className="mt-4 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Full name
        <input
          type="text"
          autoComplete="name"
          maxLength={80}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Phone
        <input
          type="tel"
          autoComplete="tel"
          maxLength={20}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Your neighbourhood
        <input
          type="text"
          list="profile-areas"
          maxLength={AREA_MAX}
          placeholder="e.g. Dhanmondi"
          value={homeArea}
          onChange={(e) => setHomeArea(e.target.value)}
          className={FIELD}
        />
        <datalist id="profile-areas">
          {AREA_SUGGESTIONS.map((area) => (
            <option key={area} value={area} />
          ))}
        </datalist>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        About me
        <textarea
          rows={3}
          maxLength={BIO_MAX}
          placeholder="A line about you and the food you love"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className={`${FIELD} resize-none`}
        />
        <span className="self-end text-xs text-muted-foreground">
          {bio.length}/{BIO_MAX}
        </span>
      </label>
      <fieldset>
        <legend className="text-sm">Favourite foods</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {FAVORITE_FOODS.map((food) => {
            const picked = foods.includes(food);
            return (
              <button
                key={food}
                type="button"
                aria-pressed={picked}
                onClick={() => toggleFood(food)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-transform active:scale-90 ${
                  picked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-foreground/70 hover:border-primary hover:text-primary"
                }`}
              >
                {food}
              </button>
            );
          })}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm">
        Email
        <input type="email" disabled value={email} className={`${FIELD} bg-muted text-muted-foreground`} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="text-sm font-semibold text-secondary">
          Saved.
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="self-start rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
