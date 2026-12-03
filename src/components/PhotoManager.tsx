"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { NO_PHOTOS, type Photo, type PhotoKind, type RestaurantPhotos } from "@/lib/restaurantPhotos";
import { deletePhoto, fetchPhotos, makeCover, uploadPhoto } from "@/lib/restaurantPhotoClient";

function Picker({ label, multiple, busy, onFiles }: { label: string; multiple?: boolean; busy: boolean; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={multiple}
        aria-label={label}
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </>
  );
}

/** Cover picture, extra photos and photos of the printed menu. Changes save immediately. */
export default function PhotoManager({
  restaurantId,
  coverUrl,
  onCoverChange,
}: {
  restaurantId: string;
  coverUrl: string | null;
  onCoverChange: (url: string | null) => void;
}) {
  const [photos, setPhotos] = useState<RestaurantPhotos>(NO_PHOTOS);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const reload = useCallback(async () => {
    try {
      setPhotos(await fetchPhotos(restaurantId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't load the photos.");
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on opening a restaurant
    reload();
  }, [reload]);

  async function run(label: string, task: () => Promise<string>) {
    setBusy(label);
    setError("");
    setNote("");
    try {
      setNote(await task());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
    await reload();
    setBusy(null);
  }

  function upload(kind: PhotoKind, files: File[]) {
    run(kind, async () => {
      for (const file of files) {
        const saved = await uploadPhoto(restaurantId, kind, file);
        if (kind === "cover") onCoverChange(saved.url);
      }
      return kind === "cover" ? "Cover photo saved." : `${files.length} photo${files.length === 1 ? "" : "s"} saved.`;
    });
  }

  function remove(photo: Photo) {
    run("remove", async () => {
      await deletePhoto(restaurantId, photo.path);
      if (photo.url === coverUrl) onCoverChange(null);
      return "Photo deleted.";
    });
  }

  function grid(list: Photo[], kind: "gallery" | "menu") {
    if (list.length === 0) return <p className="mt-2 text-sm text-muted-foreground">None yet.</p>;
    return (
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {list.map((photo) => (
          <li key={photo.path} className="overflow-hidden rounded-xl border border-border bg-card">
            <a href={photo.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element -- our own storage, already resized before upload */}
              <img src={photo.url} alt={kind === "menu" ? "Menu page" : "Restaurant photo"} className="aspect-square w-full object-cover" />
            </a>
            <div className="flex items-center justify-between gap-1 p-1.5">
              {kind === "gallery" ? (
                <button
                  type="button"
                  disabled={!!busy || photo.url === coverUrl}
                  onClick={() =>
                    run("cover", async () => {
                      onCoverChange((await makeCover(restaurantId, photo.path)).url);
                      return "That photo is now the cover.";
                    })
                  }
                  className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-primary hover:bg-muted disabled:opacity-50"
                >
                  <Star className="h-3 w-3" />
                  {photo.url === coverUrl ? "Cover" : "Use as cover"}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                disabled={!!busy}
                onClick={() => remove(photo)}
                aria-label="Delete photo"
                className="rounded-full p-1.5 text-destructive hover:bg-destructive/10 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {note && !error && (
        <p role="status" className="rounded-xl bg-brand-turquoise/10 px-3 py-2 text-sm font-semibold">
          {note}
        </p>
      )}

      <section>
        <h3 className="text-base font-bold">Cover photo</h3>
        <p className="text-xs text-muted-foreground">The main picture on cards, the map and the restaurant page.</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <div className="flex aspect-[4/3] w-56 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted text-xs text-muted-foreground">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- our own or the listing's existing picture
              <img src={coverUrl} alt="Current cover" className="h-full w-full object-cover" />
            ) : (
              "No photo of their own yet"
            )}
          </div>
          <div className="flex flex-col items-start gap-2">
            <Picker label={coverUrl ? "Replace cover" : "Upload cover"} busy={busy === "cover"} onFiles={(f) => upload("cover", f.slice(0, 1))} />
            {coverUrl && photos.cover.some((p) => p.url === coverUrl) && (
              <button type="button" disabled={!!busy} onClick={() => remove(photos.cover.find((p) => p.url === coverUrl)!)} className="text-sm font-semibold text-destructive hover:underline">
                Remove cover
              </button>
            )}
          </div>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">More photos</h3>
            <p className="text-xs text-muted-foreground">Food, rooms, the front of the building. Pick several at once.</p>
          </div>
          <Picker label="Add photos" multiple busy={busy === "gallery"} onFiles={(f) => upload("gallery", f)} />
        </div>
        {loading ? <p className="mt-2 text-sm text-muted-foreground">Loading…</p> : grid(photos.gallery, "gallery")}
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">Menu photos</h3>
            <p className="text-xs text-muted-foreground">Photos or screenshots of the printed menu. PDFs aren&apos;t supported yet.</p>
          </div>
          <Picker label="Add menu photos" multiple busy={busy === "menu"} onFiles={(f) => upload("menu", f)} />
        </div>
        {loading ? <p className="mt-2 text-sm text-muted-foreground">Loading…</p> : grid(photos.menu, "menu")}
      </section>
    </div>
  );
}
