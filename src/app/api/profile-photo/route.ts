import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AVATAR_MAX_BYTES, fileNameFromUrl, isJpeg, removeOtherAvatars, storeAvatar } from "@/lib/avatarStore";

function adminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// The user id always comes from the verified sign-in token, never from the
// request body, so nobody can touch another person's photo.
async function signedInUser(req: NextRequest, admin: SupabaseClient) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/** Upload a new photo. The caller then saves the returned link to their account. */
export async function POST(req: NextRequest) {
  try {
    const admin = adminClient();
    const user = await signedInUser(req, admin);
    if (!user) return fail("Please sign in again.", 401);

    // A little headroom over the file limit for the form wrapping.
    if (Number(req.headers.get("content-length") ?? 0) > AVATAR_MAX_BYTES + 10_000) {
      return fail("That photo is too large.", 413);
    }
    const form = await req.formData().catch(() => null);
    const photo = form?.get("photo");
    if (!(photo instanceof File)) return fail("No photo received.", 400);
    if (photo.size > AVATAR_MAX_BYTES) return fail("That photo is too large.", 413);
    const bytes = new Uint8Array(await photo.arrayBuffer());
    if (!isJpeg(bytes)) return fail("That file isn't a photo we can use.", 415);

    // Clear leftovers first so a user's folder can't keep growing.
    await removeOtherAvatars(admin, user.id, fileNameFromUrl(user.user_metadata?.avatar_url, user.id));
    const url = await storeAvatar(admin, user.id, `${crypto.randomUUID()}.jpg`, bytes);
    return NextResponse.json({ url });
  } catch (err) {
    console.error("profile photo upload failed", err);
    return fail("We couldn't save your photo. Please try again.", 500);
  }
}

/** Delete every stored photo except the one the account currently points to. */
export async function DELETE(req: NextRequest) {
  try {
    const admin = adminClient();
    const user = await signedInUser(req, admin);
    if (!user) return fail("Please sign in again.", 401);
    await removeOtherAvatars(admin, user.id, fileNameFromUrl(user.user_metadata?.avatar_url, user.id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("profile photo cleanup failed", err);
    return fail("We couldn't delete the old photo. Please try again.", 500);
  }
}
