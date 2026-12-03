// Restaurant photo files. Only the server (service role) writes to this storage
// bucket; each restaurant has a folder, split by what the picture is.
import type { SupabaseClient } from "@supabase/supabase-js";

export const PHOTO_BUCKET = "restaurant-photos";
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PHOTO_KINDS = ["cover", "gallery", "menu"] as const;
/** Per kind, so a mistake or a runaway script can't fill the storage. */
export const PHOTO_LIMIT = 30;

export type PhotoKind = (typeof PHOTO_KINDS)[number];
export type Photo = { path: string; url: string };
export type RestaurantPhotos = { cover: Photo[]; gallery: Photo[]; menu: Photo[] };

export const NO_PHOTOS: RestaurantPhotos = { cover: [], gallery: [], menu: [] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isRestaurantId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
export const isPhotoKind = (value: unknown): value is PhotoKind => PHOTO_KINDS.includes(value as PhotoKind);

/** A stored file path that really is one of this restaurant's photos. */
export function isOwnPath(path: unknown, restaurantId: string): path is string {
  if (typeof path !== "string") return false;
  const parts = path.split("/");
  return parts.length === 3 && parts[0] === restaurantId && isPhotoKind(parts[1]) && /^[0-9a-f-]+\.jpg$/i.test(parts[2]);
}

export function publicUrl(client: SupabaseClient, path: string): string {
  return client.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function listKind(client: SupabaseClient, restaurantId: string, kind: PhotoKind): Promise<Photo[]> {
  const { data, error } = await client.storage
    .from(PHOTO_BUCKET)
    .list(`${restaurantId}/${kind}`, { limit: 100, sortBy: { column: "created_at", order: "asc" } });
  if (error) {
    // No bucket yet means no photos yet.
    if (/not found/i.test(error.message)) return [];
    throw new Error(error.message);
  }
  return (data ?? [])
    .filter((f) => f.name.endsWith(".jpg"))
    .map((f) => {
      const path = `${restaurantId}/${kind}/${f.name}`;
      return { path, url: publicUrl(client, path) };
    });
}

export async function listPhotos(client: SupabaseClient, restaurantId: string): Promise<RestaurantPhotos> {
  const [cover, gallery, menu] = await Promise.all(PHOTO_KINDS.map((k) => listKind(client, restaurantId, k)));
  return { cover, gallery, menu };
}

export async function storePhoto(client: SupabaseClient, path: string, bytes: Uint8Array): Promise<string> {
  const bucket = client.storage.from(PHOTO_BUCKET);
  const upload = () => bucket.upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000" });
  let { error } = await upload();
  if (error && /bucket not found/i.test(error.message)) {
    const { error: createError } = await client.storage.createBucket(PHOTO_BUCKET, {
      public: true,
      fileSizeLimit: PHOTO_MAX_BYTES,
      allowedMimeTypes: ["image/jpeg"],
    });
    if (createError && !/already exists/i.test(createError.message)) throw new Error(createError.message);
    ({ error } = await upload());
  }
  if (error) throw new Error(error.message);
  return publicUrl(client, path);
}

export async function removePhotos(client: SupabaseClient, paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await client.storage.from(PHOTO_BUCKET).remove(paths);
  if (error) throw new Error(error.message);
}
