import { FREE_LIMITS, ownPhoto, photoType } from "@/lib/api-schemas/app-church";

const BUCKET = "free-item-photos";
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * Saves a free item's photo in its giver's own folder and returns where it is kept; null when the bytes
 * are not a picture or are too large. `userId` must come from the verified caller.
 */
export async function storeFreePhoto(userId: string, base64: string): Promise<string | null> {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const type = photoType(bytes);
  if (!type || bytes.length > FREE_LIMITS.photoBytes) return null;
  const { requireCleanPhoto } = await import("@/lib/media-scan.server");
  await requireCleanPhoto(bytes);
  const path = `${userId}/${crypto.randomUUID()}.${EXT[type]}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: type });
  if (error) throw new Error(error.message);
  return path;
}

export async function removeFreePhoto(path: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.storage.from(BUCKET).remove([path]);
}

/** Everything a member uploaded, removed with their account. */
export async function removeFreePhotosOf(userId: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: files } = await supabaseAdmin.storage.from(BUCKET).list(userId, { limit: 1000 });
  if (files && files.length > 0) {
    await supabaseAdmin.storage.from(BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
  }
}

/**
 * Short-lived addresses for the photos of items the caller was already allowed to read. The files are
 * private; a photo outside its giver's own folder is never signed.
 */
export async function signFreePhotos(
  items: { id: string; owner_id: string; photo_path: string | null }[],
): Promise<Map<string, string>> {
  const pathById = new Map<string, string>();
  for (const item of items) {
    const path = ownPhoto(item.photo_path, item.owner_id);
    if (path) pathById.set(item.id, path);
  }
  const urlById = new Map<string, string>();
  if (pathById.size === 0) return urlById;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: signed } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrls([...new Set(pathById.values())], 60 * 60 * 24 * 7);
  const urlByPath = new Map<string, string>();
  for (const s of signed ?? []) if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
  for (const [id, path] of pathById) {
    const url = urlByPath.get(path);
    if (url) urlById.set(id, url);
  }
  return urlById;
}

/**
 * A listed free item, read as the caller, so it is one they may see; null when it is gone, hidden
 * or its giver is someone the caller blocked.
 */
export async function openFreeItem(
  supabase: import("@supabase/supabase-js").SupabaseClient<
    import("@/integrations/supabase/types").Database
  >,
  userId: string | null,
  id: string,
): Promise<{ id: string; ownerId: string; title: string; anonymous: boolean } | null> {
  const { data, error } = await supabase
    .from("church_free_items")
    .select("id, owner_id, title, anonymous")
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { blockedBy } = await import("@/lib/blocks.server");
  if ((await blockedBy(supabase, userId)).includes(data.owner_id)) return null;
  return { id: data.id, ownerId: data.owner_id, title: data.title, anonymous: data.anonymous };
}

/** Amen and comment totals only; no member's Amen is read out. */
export async function freeCounts(
  ids: string[],
): Promise<Map<string, { amens: number; comments: number }>> {
  const counts = new Map<string, { amens: number; comments: number }>();
  if (ids.length === 0) return counts;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("free_item_counts", { ids });
  if (error) throw error;
  for (const row of data) counts.set(row.item_id, { amens: row.amens, comments: row.comments });
  return counts;
}
