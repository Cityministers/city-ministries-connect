import { FREE_LIMITS, ownPhoto, photoType } from "@/lib/api-schemas/app-church";

const BUCKET = "contact-photos";
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * Saves a contact's photo in its owner's own folder and returns where it is kept; null when the bytes
 * are not a picture or are too large. `userId` must come from the verified caller.
 */
export async function storeContactPhoto(userId: string, base64: string): Promise<string | null> {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const type = photoType(bytes);
  if (!type || bytes.length > FREE_LIMITS.photoBytes) return null;
  const path = `${userId}/${crypto.randomUUID()}.${EXT[type]}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: type });
  if (error) throw new Error(error.message);
  return path;
}

/** Removes a photo, and only from the folder of the member it is removed for. */
export async function removeContactPhoto(userId: string, path: string | null): Promise<void> {
  const own = ownPhoto(path, userId);
  if (!own) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.storage.from(BUCKET).remove([own]);
}

/** Every contact photo a member saved, removed with their account. */
export async function removeContactPhotosOf(userId: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: files } = await supabaseAdmin.storage.from(BUCKET).list(userId, { limit: 1000 });
  if (files && files.length > 0) {
    await supabaseAdmin.storage.from(BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
  }
}

/**
 * Short-lived addresses for the photos of contacts the caller already read as themselves. The files
 * are private; a photo outside its owner's own folder is never signed.
 */
export async function signContactPhotos(
  userId: string,
  rows: { id: string; photo_path: string | null }[],
): Promise<Map<string, string>> {
  const pathById = new Map<string, string>();
  for (const row of rows) {
    const path = ownPhoto(row.photo_path, userId);
    if (path) pathById.set(row.id, path);
  }
  const urlById = new Map<string, string>();
  if (pathById.size === 0) return urlById;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: signed } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrls([...pathById.values()], 60 * 60 * 24 * 7);
  const urlByPath = new Map<string, string>();
  for (const s of signed ?? []) if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
  for (const [id, path] of pathById) {
    const url = urlByPath.get(path);
    if (url) urlById.set(id, url);
  }
  return urlById;
}
