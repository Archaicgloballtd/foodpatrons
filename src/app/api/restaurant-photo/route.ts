import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isJpeg } from "@/lib/avatarStore";
import {
  PHOTO_LIMIT,
  PHOTO_MAX_BYTES,
  isOwnPath,
  isPhotoKind,
  isRestaurantId,
  listPhotos,
  publicUrl,
  removePhotos,
  storePhoto,
} from "@/lib/restaurantPhotos";

function adminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/** Only an admin, or staff of that very restaurant, may change its photos. */
async function mayEdit(req: NextRequest, client: SupabaseClient, restaurantId: string): Promise<NextResponse | null> {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return fail("Please sign in again.", 401);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return fail("Please sign in again.", 401);
  const [{ data: profile }, { data: staff }] = await Promise.all([
    client.from("profiles").select("role").eq("id", data.user.id).maybeSingle(),
    client.from("restaurant_staff").select("id").eq("user_id", data.user.id).eq("restaurant_id", restaurantId).limit(1),
  ]);
  if (profile?.role === "admin" || staff?.length) return null;
  return fail("You can't change this restaurant's photos.", 403);
}

async function setCover(client: SupabaseClient, restaurantId: string, url: string | null) {
  const { error } = await client.from("restaurants").update({ cover_image_url: url, image_url: url }).eq("id", restaurantId);
  if (error) throw new Error(error.message);
}

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get("restaurantId");
    if (!isRestaurantId(restaurantId)) return fail("Unknown restaurant.", 400);
    const client = adminClient();
    const refused = await mayEdit(req, client, restaurantId);
    if (refused) return refused;
    return NextResponse.json(await listPhotos(client, restaurantId));
  } catch (err) {
    console.error("restaurant photo list failed", err);
    return fail("We couldn't load the photos.", 500);
  }
}

/** Upload one photo. A cover replaces the restaurant's main picture straight away. */
export async function POST(req: NextRequest) {
  try {
    if (Number(req.headers.get("content-length") ?? 0) > PHOTO_MAX_BYTES + 10_000) return fail("That photo is too large.", 413);
    const form = await req.formData().catch(() => null);
    const restaurantId = form?.get("restaurantId");
    const kind = form?.get("kind");
    const photo = form?.get("photo");
    if (!isRestaurantId(restaurantId) || !isPhotoKind(kind)) return fail("Unknown restaurant or photo type.", 400);

    const client = adminClient();
    const refused = await mayEdit(req, client, restaurantId);
    if (refused) return refused;
    const { data: restaurant } = await client.from("restaurants").select("id").eq("id", restaurantId).maybeSingle();
    if (!restaurant) return fail("That restaurant no longer exists.", 404);

    if (!(photo instanceof File)) return fail("No photo received.", 400);
    if (photo.size > PHOTO_MAX_BYTES) return fail("That photo is too large.", 413);
    const bytes = new Uint8Array(await photo.arrayBuffer());
    if (!isJpeg(bytes)) return fail("That file isn't a photo we can use.", 415);

    const existing = (await listPhotos(client, restaurantId))[kind];
    if (kind !== "cover" && existing.length >= PHOTO_LIMIT) return fail(`That's the limit of ${PHOTO_LIMIT} photos. Remove one first.`, 409);

    const path = `${restaurantId}/${kind}/${crypto.randomUUID()}.jpg`;
    const url = await storePhoto(client, path, bytes);
    if (kind === "cover") {
      await setCover(client, restaurantId, url);
      await removePhotos(client, existing.map((p) => p.path));
    }
    return NextResponse.json({ path, url });
  } catch (err) {
    console.error("restaurant photo upload failed", err);
    return fail("We couldn't save the photo. Please try again.", 500);
  }
}

/** Make an already-uploaded photo the cover. */
export async function PATCH(req: NextRequest) {
  try {
    const { restaurantId, path } = (await req.json().catch(() => ({}))) as { restaurantId?: unknown; path?: unknown };
    if (!isRestaurantId(restaurantId) || !isOwnPath(path, restaurantId)) return fail("Unknown photo.", 400);
    const client = adminClient();
    const refused = await mayEdit(req, client, restaurantId);
    if (refused) return refused;
    const url = publicUrl(client, path);
    await setCover(client, restaurantId, url);
    return NextResponse.json({ url });
  } catch (err) {
    console.error("restaurant cover change failed", err);
    return fail("We couldn't change the cover.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { restaurantId, path } = (await req.json().catch(() => ({}))) as { restaurantId?: unknown; path?: unknown };
    if (!isRestaurantId(restaurantId) || !isOwnPath(path, restaurantId)) return fail("Unknown photo.", 400);
    const client = adminClient();
    const refused = await mayEdit(req, client, restaurantId);
    if (refused) return refused;
    // If it was the cover, clear that first so the site never points at a missing file.
    const { data: row } = await client.from("restaurants").select("cover_image_url").eq("id", restaurantId).maybeSingle();
    if (row?.cover_image_url === publicUrl(client, path)) await setCover(client, restaurantId, null);
    await removePhotos(client, [path]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("restaurant photo delete failed", err);
    return fail("We couldn't delete the photo.", 500);
  }
}
