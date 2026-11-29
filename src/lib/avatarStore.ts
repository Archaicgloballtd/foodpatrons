// Server-side handling of profile photo files. Only the server (service role)
// writes to this storage bucket; each user gets a folder named after their id.
import type { SupabaseClient } from "@supabase/supabase-js";

export const AVATAR_BUCKET = "avatars";
export const AVATAR_MAX_BYTES = 1024 * 1024;

/** The browser always sends a re-encoded JPEG, so nothing else is accepted. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/** The file name inside the user's folder that a saved photo link points to. */
export function fileNameFromUrl(url: unknown, userId: string): string | null {
  if (typeof url !== "string") return null;
  const marker = `/${AVATAR_BUCKET}/${userId}/`;
  const at = url.indexOf(marker);
  return at === -1 ? null : url.slice(at + marker.length);
}

/** Delete every photo in the user's folder except `keepName`. */
export async function removeOtherAvatars(admin: SupabaseClient, userId: string, keepName: string | null) {
  const bucket = admin.storage.from(AVATAR_BUCKET);
  const { data: files, error } = await bucket.list(userId, { limit: 100 });
  if (error) {
    // No bucket yet means there is nothing to delete.
    if (/not found/i.test(error.message)) return;
    throw new Error(error.message);
  }
  const stale = (files ?? []).filter((f) => f.name !== keepName).map((f) => `${userId}/${f.name}`);
  if (stale.length === 0) return;
  const { error: removeError } = await bucket.remove(stale);
  if (removeError) throw new Error(removeError.message);
}

/** Save a photo and return its public link. Creates the bucket on first use. */
export async function storeAvatar(admin: SupabaseClient, userId: string, fileName: string, bytes: Uint8Array) {
  const bucket = admin.storage.from(AVATAR_BUCKET);
  const path = `${userId}/${fileName}`;
  const upload = () => bucket.upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000" });

  let { error } = await upload();
  if (error && /bucket not found/i.test(error.message)) {
    const { error: createError } = await admin.storage.createBucket(AVATAR_BUCKET, {
      public: true,
      fileSizeLimit: AVATAR_MAX_BYTES,
      allowedMimeTypes: ["image/jpeg"],
    });
    if (createError && !/already exists/i.test(createError.message)) throw new Error(createError.message);
    ({ error } = await upload());
  }
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}
