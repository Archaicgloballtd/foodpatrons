"use client";

import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { removeProfilePhoto, uploadProfilePhoto } from "@/lib/profilePhoto";

export default function ProfilePhotoPicker({ url, initials }: { url: string | null; initials: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset so choosing the same file again still triggers a change.
    e.target.value = "";
    if (file) run(() => uploadProfilePhoto(file));
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-label={url ? "Change profile photo" : "Add profile photo"}
        className="group relative rounded-full transition-transform hover:scale-105 active:scale-95"
      >
        <UserAvatar url={url} initials={initials} className="h-24 w-24 text-3xl" />
        <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        </span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
      <div className="flex items-center gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="text-primary hover:underline"
        >
          {busy ? "Saving…" : url ? "Change photo" : "Add photo"}
        </button>
        {url && !busy && (
          <button
            type="button"
            onClick={() => run(removeProfilePhoto)}
            className="text-muted-foreground hover:text-destructive hover:underline"
          >
            Remove
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="max-w-40 text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
