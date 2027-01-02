import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { photoType } from "./api-schemas/app-church";
import { placeLabel } from "./api-schemas/app-feed";
import { ownShotFile, SHOT_LIMITS } from "./api-schemas/app-shots";

type Db = SupabaseClient<Database>;

/** The website's neighborhood videos: private files, shown through short-lived signed addresses. */
export const SHOT_BUCKET = "neighborhood-videos";
export const SHOT_COLUMNS =
  "id, owner_id, kind, title, description, city, zip, video_path, thumbnail_path, duration_seconds, status, created_at" as const;

export type ShotRow = Pick<
  Database["public"]["Tables"]["neighborhood_videos"]["Row"],
  | "id"
  | "owner_id"
  | "kind"
  | "title"
  | "description"
  | "city"
  | "zip"
  | "video_path"
  | "thumbnail_path"
  | "duration_seconds"
  | "status"
  | "created_at"
>;

/**
 * What the phone shows for rows the caller could already read. Names are read as the caller, so a
 * visitor gets none; only files in each owner's own folder are signed.
 */
export async function showShots(supabase: Db, userId: string | null, rows: ShotRow[]) {
  if (rows.length === 0) return [];
  const owners = [...new Set(rows.map((row) => row.owner_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", owners);
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name?.trim() || null]));

  const paths = [
    ...new Set(
      rows.flatMap((row) =>
        [row.video_path, row.thumbnail_path].filter((path) => ownShotFile(path, row.owner_id)),
      ),
    ),
  ] as string[];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage
      .from(SHOT_BUCKET)
      .createSignedUrls(paths, 3600);
    if (error) throw new Error(error.message);
    for (const entry of signed ?? [])
      if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  }

  return rows.map((row) => ({
    id: row.id,
    kind: row.kind === "concern" ? ("concern" as const) : ("tour" as const),
    title: row.title,
    description: row.description,
    place: placeLabel(row.city, row.zip),
    author: names.get(row.owner_id) ?? null,
    seconds: row.duration_seconds,
    coverUrl: row.thumbnail_path ? (urls.get(row.thumbnail_path) ?? null) : null,
    videoUrl: urls.get(row.video_path) ?? null,
    mine: row.owner_id === userId,
    waiting: row.status !== "approved",
    postedAt: new Date(row.created_at).toISOString(),
  }));
}

/** Whether the member's upload really arrived in their folder and is small enough. */
export async function shotArrived(userId: string, uploadId: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: files } = await supabaseAdmin.storage
    .from(SHOT_BUCKET)
    .list(userId, { search: uploadId, limit: 5 });
  return Boolean(
    files?.some(
      (file) =>
        file.name === uploadId && Number(file.metadata?.["size"] ?? 0) <= SHOT_LIMITS.videoBytes,
    ),
  );
}

/** Saves the still beside its video; null when the bytes are not a picture or are too large. */
export async function storeShotCover(
  userId: string,
  uploadId: string,
  base64: string,
): Promise<string | null> {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  if (photoType(bytes) !== "image/jpeg" || bytes.length > SHOT_LIMITS.coverBytes) return null;
  const path = `${userId}/${uploadId.replace(/\.[a-z0-9]+$/, "")}.jpg`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage
    .from(SHOT_BUCKET)
    .upload(path, bytes, { contentType: "image/jpeg", upsert: true });
  return error ? null : path;
}

/** Removes a member's own shot files; anything outside their folder is left alone. */
export async function removeShotFiles(userId: string, paths: (string | null)[]): Promise<void> {
  const own = paths.filter((path) => ownShotFile(path, userId)) as string[];
  if (own.length === 0) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.storage.from(SHOT_BUCKET).remove(own);
}
