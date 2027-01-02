import { EventAudience } from "./app-audience";
import { z } from "zod/v4";

/**
 * Events are posted by a church the site owner approved for them: the church itself, or a member
 * it made a moderator. Registration alone, or moderating an unapproved church, never allows it.
 */
export function eventHostAllowed(
  church: { owner_id: string; status: string; events_approved: boolean } | null,
  userId: string,
  moderator = false,
) {
  return Boolean(
    church &&
      userId &&
      (church.owner_id === userId || moderator) &&
      church.status === "active" &&
      church.events_approved,
  );
}
export function localEventTime(local: string, zone: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(local)) return null;
  try {
    const target = Date.parse(local.replace(" ", "T") + ":00Z");
    if (!Number.isFinite(target)) return null;
    const format = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    let guess = target;
    for (let i = 0; i < 3; i++) {
      const shown = format.format(new Date(guess));
      guess += target - Date.parse(shown.replace(" ", "T") + ":00Z");
    }
    if (format.format(new Date(guess)) !== local) return null;
    return new Date(guess).toISOString();
  } catch {
    return null;
  }
}
export const EventInput = z.object({
  churchId: z.uuid(),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  localTime: z.string(),
  timeZone: z.string().max(80),
  venue: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  zip: z.string().trim().min(1).max(20),
  /** Everyone, or only the hosting church's people; left out, everyone. */
  audience: EventAudience.optional(),
});
export const EventMedia = z.object({ id: z.uuid(), video: z.boolean(), url: z.string() });
export const CommunityEvent = z.object({
  id: z.uuid(),
  churchId: z.uuid(),
  host: z.string(),
  title: z.string(),
  description: z.string(),
  startsAt: z.string(),
  timeZone: z.string(),
  venue: z.string(),
  city: z.string(),
  zip: z.string(),
  canceled: z.boolean(),
  mine: z.boolean(),
  canEdit: z.boolean(),
  /** The hosting church's picture, or null when it has none. */
  hostPhotoUrl: z.string().nullable(),
  /** The event's photos and videos, oldest first. */
  media: z.array(EventMedia),
  amens: z.number(),
  /** The caller said Amen to this event. */
  amened: z.boolean(),
  comments: z.number(),
});

export const EVENT_LIMITS = {
  media: 8,
  videos: 2,
  photoBytes: 700_000,
  comment: { min: 1, max: 600 },
} as const;

/** The video files an event accepts, and the ending each is kept under. */
export const VIDEO_TYPES = { "video/mp4": "mp4", "video/quicktime": "mov" } as const;

export const NewEventPhoto = z.object({
  id: z.uuid(),
  /** The photo as base64, already shrunk by the phone. */
  photo: z.string().max(Math.ceil(EVENT_LIMITS.photoBytes / 3) * 4),
});
export const NewEventVideo = z.object({
  id: z.uuid(),
  type: z.enum(["video/mp4", "video/quicktime"]),
});
export const VideoUpload = z.object({
  /** Where the phone sends the file. */
  uploadUrl: z.string(),
  /** Names the upload when the phone says it is finished. */
  uploadId: z.string(),
});
export const FinishedEventVideo = z.object({
  id: z.uuid(),
  uploadId: z.string().regex(/^[0-9a-f-]{36}\.(mp4|mov)$/),
  /** Up to three stills from the video as base64 JPEG, looked at before the video is shown. */
  frames: z.array(z.string().max(400_000)).max(3).optional(),
});

/** Whether another photo or video still fits on an event. */
export function mediaRoom(have: { kind: string }[], adding: "photo" | "video"): boolean {
  if (have.length >= EVENT_LIMITS.media) return false;
  return adding === "photo" || have.filter((m) => m.kind === "video").length < EVENT_LIMITS.videos;
}

/** Media is kept only in its own event's folder, so a row can never point at another event's file. */
export function ownMedia(path: string, eventId: string): boolean {
  return path.startsWith(`${eventId}/`) && !path.includes("..");
}

export const EventAmen = z.object({ id: z.uuid(), on: z.boolean() });
export const EventAmens = z.object({ amens: z.number(), amened: z.boolean() });

export const EventComment = z.object({
  id: z.uuid(),
  author: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  /** The caller wrote it. */
  mine: z.boolean(),
  /** The caller may remove it: its writer, or the hosting church. */
  canRemove: z.boolean(),
  /** One of the writer's active ministry posts, which opens their page; null when they have none. */
  personId: z.string().nullable().default(null),
});
export const NewEventComment = z.object({
  id: z.uuid(),
  body: z.string().trim().min(EVENT_LIMITS.comment.min).max(EVENT_LIMITS.comment.max),
});
export const EventContact = z.object({ id: z.uuid(), body: z.string().trim().min(1).max(1000) });
