import { FREE_LIMITS, photoType } from "@/lib/api-schemas/app-church";
import { ownAvatarPath } from "@/lib/api-schemas/app-ministers";

const BUCKET = "ministry-avatars";
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * Checks a member's new profile picture and saves it in their own folder, returning where it is
 * kept; null when the bytes are not a picture or are too large. `userId` must be the verified caller.
 */
export async function storeMyPhoto(userId: string, base64: string): Promise<string | null> {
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
  const path = `${userId}/profile-${crypto.randomUUID()}.${EXT[type]}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: type });
  if (error) throw new Error(error.message);
  return path;
}

/** A short-lived address for the member's own profile picture; never one outside their folder. */
export async function signMyPhoto(userId: string, stored: string | null | undefined): Promise<string | null> {
  const path = ownAvatarPath(userId, stored);
  if (!path) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 7);
  return data?.signedUrl ?? null;
}
