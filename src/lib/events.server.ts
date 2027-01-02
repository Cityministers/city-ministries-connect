import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";

import {
  EVENT_LIMITS,
  eventHostAllowed,
  ownMedia,
  type CommunityEvent,
} from "./api-schemas/app-events";
import { photoType } from "./api-schemas/app-church";

type Db = SupabaseClient<Database>;

export const EVENT_BUCKET = "event-media";
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export const EVENT_COLUMNS =
  "*, churches!inner(name,owner_id,status,events_approved,avatar_url)" as const;

type Row = Database["public"]["Tables"]["community_events"]["Row"] & {
  churches: {
    name: string;
    owner_id: string;
    status: string;
    events_approved: boolean;
    avatar_url: string | null;
  };
};

/**
 * Turns events the caller was already allowed to read into what the phone shows: the church's
 * picture, the event's photos and videos, and its Amens and comments.
 */
export async function showEvents(
  supabase: Db,
  userId: string | null,
  rows: Row[],
): Promise<z.infer<typeof CommunityEvent>[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [media, counts, mine] = await Promise.all([
    supabase
      .from("community_event_media")
      .select("id, event_id, kind, path")
      .in("event_id", ids)
      .order("created_at")
      .order("id")
      .limit(ids.length * EVENT_LIMITS.media),
    // Totals only: no member's Amen is read out.
    supabaseAdmin.rpc("event_counts", { ids }),
    userId
      ? supabase.from("event_amens").select("event_id").eq("giver_id", userId).in("event_id", ids)
      : Promise.resolve({ data: [] as { event_id: string }[], error: null }),
  ]);
  if (media.error) throw media.error;
  if (counts.error) throw counts.error;
  if (mine.error) throw mine.error;

  const files = media.data.filter((m) => ownMedia(m.path, m.event_id));
  const urlByPath = new Map<string, string>();
  if (files.length > 0) {
    const { data: signed } = await supabaseAdmin.storage.from(EVENT_BUCKET).createSignedUrls(
      files.map((m) => m.path),
      60 * 60 * 24 * 7,
    );
    for (const s of signed ?? []) if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
  }
  const { signChurchMedia } = await import("./church-profile.server");
  const faces = await signChurchMedia(rows.map((r) => r.churches.avatar_url ?? ""));
  const countById = new Map((counts.data ?? []).map((c) => [c.event_id, c]));
  const moderated = await moderatedChurches(
    supabase,
    userId,
    rows.filter((r) => r.churches.owner_id !== userId).map((r) => r.church_id),
  );
  const amened = new Set((mine.data ?? []).map((a) => a.event_id));

  return rows.map((r) => ({
    id: r.id,
    churchId: r.church_id,
    host: r.churches.name,
    title: r.title,
    description: r.description,
    startsAt: r.starts_at,
    timeZone: r.time_zone,
    venue: r.venue,
    city: r.city,
    zip: r.zip,
    canceled: r.status === "canceled",
    mine: r.owner_id === userId,
    canEdit: eventHostAllowed(r.churches, userId ?? "", moderated.has(r.church_id)),
    hostPhotoUrl: faces.get(r.churches.avatar_url ?? "") ?? null,
    media: files
      .filter((m) => m.event_id === r.id && urlByPath.has(m.path))
      .map((m) => ({ id: m.id, video: m.kind === "video", url: urlByPath.get(m.path)! })),
    amens: countById.get(r.id)?.amens ?? 0,
    amened: amened.has(r.id),
    comments: countById.get(r.id)?.comments ?? 0,
  }));
}

/**
 * An upcoming event read as the caller, so only one they may see; null when it is gone, canceled
 * or over, or its church is someone the caller blocked.
 */
export async function openEvent(
  supabase: Db,
  userId: string | null,
  eventId: string,
): Promise<{ id: string; ownerId: string; title: string } | null> {
  const { data, error } = await supabase
    .from("community_events")
    .select("id, owner_id, title, churches!inner(status, events_approved)")
    .eq("id", eventId)
    .eq("status", "active")
    .eq("churches.status", "active")
    .eq("churches.events_approved", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { blockedBy } = await import("./blocks.server");
  if ((await blockedBy(supabase, userId)).includes(data.owner_id)) return null;
  return { id: data.id, ownerId: data.owner_id, title: data.title };
}

/** The churches, out of these, where the caller is an accepted member made moderator. */
export async function moderatedChurches(
  supabase: Db,
  userId: string | null,
  churchIds: string[],
): Promise<Set<string>> {
  if (!userId || churchIds.length === 0) return new Set();
  const { data, error } = await supabase
    .from("church_members")
    .select("church_id")
    .eq("user_id", userId)
    .eq("role", "moderator")
    .eq("status", "approved")
    .in("church_id", [...new Set(churchIds)]);
  if (error) throw error;
  return new Set(data.map((m) => m.church_id));
}

/** Whether the caller may post and edit events for this church: the approved church or one of its moderators. */
export async function mayHostEvents(supabase: Db, userId: string, churchId: string): Promise<boolean> {
  const { data: church, error } = await supabase
    .from("churches")
    .select("owner_id, status, events_approved")
    .eq("id", churchId)
    .maybeSingle();
  if (error) throw error;
  if (!church) return false;
  const moderator =
    church.owner_id !== userId && (await moderatedChurches(supabase, userId, [churchId])).has(churchId);
  return eventHostAllowed(church, userId, moderator);
}

/** The event when the caller is its approved hosting church or one of its moderators, with the media it already has. */
export async function hostedEvent(supabase: Db, userId: string, eventId: string) {
  const { data, error } = await supabase
    .from("community_events")
    .select("id, church_id, status")
    .eq("id", eventId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.status !== "active") return null;
  if (!(await mayHostEvents(supabase, userId, data.church_id))) return null;
  const { data: media, error: mediaError } = await supabase
    .from("community_event_media")
    .select("id, kind, path")
    .eq("event_id", eventId);
  if (mediaError) throw mediaError;
  return { id: data.id, media };
}

/** Saves a photo in its event's folder; null when the bytes are not a picture or are too large. */
export async function storeEventPhoto(eventId: string, base64: string): Promise<string | null> {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const type = photoType(bytes);
  if (!type || bytes.length > EVENT_LIMITS.photoBytes) return null;
  const { requireCleanPhoto } = await import("@/lib/media-scan.server");
  await requireCleanPhoto(bytes);
  const path = `${eventId}/${crypto.randomUUID()}.${EXT[type]}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage
    .from(EVENT_BUCKET)
    .upload(path, bytes, { contentType: type });
  if (error) throw new Error(error.message);
  return path;
}

/** Lists a stored file on its event and answers with what the phone shows. `eventId` is already checked. */
export async function addEventMedia(eventId: string, kind: "photo" | "video", path: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("community_event_media")
    .insert({ event_id: eventId, kind, path })
    .select("id")
    .single();
  if (error) throw error;
  const { data: signed } = await supabaseAdmin.storage
    .from(EVENT_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24 * 7);
  return { id: data.id, video: kind === "video", url: signed?.signedUrl ?? "" };
}

/** Everything an event's church uploaded for the events it owns, removed with the account. */
export async function removeEventMediaOf(userId: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: events } = await supabaseAdmin
    .from("community_events")
    .select("id")
    .eq("owner_id", userId);
  const ids = (events ?? []).map((e) => e.id);
  if (ids.length === 0) return;
  const { data: media } = await supabaseAdmin
    .from("community_event_media")
    .select("path")
    .in("event_id", ids);
  const paths = (media ?? []).map((m) => m.path);
  if (paths.length > 0) await supabaseAdmin.storage.from(EVENT_BUCKET).remove(paths);
}
