// Browser side of adding and removing a profile photo.
import { supabase } from "@/lib/supabase";

const SIZE = 512;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

/**
 * Crop to a centred square and shrink to a small JPEG. This lets people pick a
 * large phone photo, and re-drawing it drops hidden data such as GPS location.
 */
export async function prepareSquarePhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a photo.");
  if (file.size > MAX_INPUT_BYTES) throw new Error("That photo is over 20 MB. Please choose a smaller one.");

  const unreadable = "This browser can't open that photo. Try a JPG or PNG.";
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error(unreadable);
  });

  const side = Math.min(bitmap.width, bitmap.height);
  const output = Math.min(SIZE, side);
  const canvas = document.createElement("canvas");
  canvas.width = output;
  canvas.height = output;
  const context = canvas.getContext("2d");
  if (!context) throw new Error(unreadable);
  // JPEG has no transparency; without this, see-through areas turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, output, output);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, output, output);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error(unreadable);
  return blob;
}

async function callPhotoRoute(init: RequestInit): Promise<{ url?: string }> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Please sign in again.");
  const response = await fetch("/api/profile-photo", {
    ...init,
    headers: { Authorization: `Bearer ${data.session.access_token}` },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Something went wrong. Please try again.");
  return body;
}

export async function uploadProfilePhoto(file: File) {
  const photo = await prepareSquarePhoto(file);
  const form = new FormData();
  form.append("photo", photo, "photo.jpg");
  const { url } = await callPhotoRoute({ method: "POST", body: form });
  if (!url) throw new Error("We couldn't save your photo. Please try again.");

  const { error } = await supabase.auth.updateUser({ data: { avatar_url: url } });
  if (error) throw new Error(error.message);
  // Delete the previous file. If this fails, the next upload clears it.
  await callPhotoRoute({ method: "DELETE" }).catch(() => {});
}

export async function removeProfilePhoto() {
  const { error } = await supabase.auth.updateUser({ data: { avatar_url: null } });
  if (error) throw new Error(error.message);
  await callPhotoRoute({ method: "DELETE" }).catch(() => {
    throw new Error("Removed from your profile, but the file wasn't deleted. Contact us if you need it erased.");
  });
}
