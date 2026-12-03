// Browser side of managing a restaurant's photos.
import { supabase } from "@/lib/supabase";
import { PHOTO_MAX_BYTES, type PhotoKind, type RestaurantPhotos } from "@/lib/restaurantPhotos";

const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/**
 * Shrinks a picked photo to a JPEG that fits the limit, keeping its shape.
 * Menus are kept larger so the prices stay readable. Re-drawing also drops
 * hidden data such as where the photo was taken.
 */
export async function prepareRestaurantPhoto(file: File, kind: PhotoKind): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} isn't a photo. Use a JPG or PNG.`);
  if (file.size > MAX_INPUT_BYTES) throw new Error(`${file.name} is over 25 MB. Please choose a smaller one.`);
  const unreadable = `This browser can't open ${file.name}. Try a JPG or PNG.`;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error(unreadable);
  });

  let edge = kind === "menu" ? 2200 : 1600;
  for (const quality of [0.86, 0.8, 0.72, 0.62, 0.52]) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error(unreadable);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) throw new Error(unreadable);
    if (blob.size <= PHOTO_MAX_BYTES) {
      bitmap.close();
      return blob;
    }
    edge = Math.round(edge * 0.85);
  }
  bitmap.close();
  throw new Error(`${file.name} couldn't be made small enough. Try cropping it.`);
}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Please sign in again.");
  const response = await fetch(url, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${data.session.access_token}` },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Something went wrong. Please try again.");
  return body as T;
}

export function fetchPhotos(restaurantId: string) {
  return call<RestaurantPhotos>(`/api/restaurant-photo?restaurantId=${encodeURIComponent(restaurantId)}`, { method: "GET" });
}

export async function uploadPhoto(restaurantId: string, kind: PhotoKind, file: File) {
  const blob = await prepareRestaurantPhoto(file, kind);
  const form = new FormData();
  form.append("restaurantId", restaurantId);
  form.append("kind", kind);
  form.append("photo", blob, "photo.jpg");
  return call<{ path: string; url: string }>("/api/restaurant-photo", { method: "POST", body: form });
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export function makeCover(restaurantId: string, path: string) {
  return call<{ url: string }>("/api/restaurant-photo", json("PATCH", { restaurantId, path }));
}

export function deletePhoto(restaurantId: string, path: string) {
  return call<{ ok: true }>("/api/restaurant-photo", json("DELETE", { restaurantId, path }));
}
