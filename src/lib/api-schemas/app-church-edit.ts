import { z } from "zod/v4";

import { NewChurch } from "./app-posting";

/** What a church's own page holds above its name: the website's limit of eight, two of them videos at most. */
export const CHURCH_MEDIA = {
  items: 8,
  videos: 2,
  photoBytes: 700_000,
  videoBytes: 50 * 1024 * 1024,
} as const;

/** The church's details as its owner edits them; the same fields as registering one. */
export const ChurchDetails = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  address: z.string(),
  city: z.string(),
  zip: z.string(),
  serviceTimes: z.string(),
  phone: z.string(),
  website: z.string(),
});

export const ChurchMediaItem = z.object({
  /** Names the photo or video when the church removes it. */
  id: z.string(),
  url: z.string(),
  video: z.boolean(),
});

export const ChurchEditing = z.object({ details: ChurchDetails, media: z.array(ChurchMediaItem) });

export const ChurchDetailsChange = NewChurch.extend({ id: z.uuid() });

export const NewChurchPhoto = z.object({
  id: z.uuid(),
  /** The photo as base64, already shrunk by the phone. */
  photo: z.string().max(Math.ceil(CHURCH_MEDIA.photoBytes / 3) * 4),
});
export const NewChurchVideo = z.object({ id: z.uuid(), type: z.enum(["video/mp4", "video/quicktime"]) });
export const FinishedChurchVideo = z.object({
  id: z.uuid(),
  uploadId: z.string().regex(/^church-[0-9a-f-]{36}\.(mp4|mov)$/),
  /** Up to three stills from the video as base64 JPEG, looked at before the video is shown. */
  frames: z.array(z.string().max(400_000)).max(3).optional(),
});
export const ChurchMediaRef = z.object({ id: z.uuid(), mediaId: z.string().min(1).max(300) });

type Entry = { path: string; kind: "image" | "video" };

/** Whether another photo or video still fits on a church's page. */
export function churchMediaRoom(have: Entry[], adding: "image" | "video"): boolean {
  if (have.length >= CHURCH_MEDIA.items) return false;
  return adding === "image" || have.filter((m) => m.kind === "video").length < CHURCH_MEDIA.videos;
}

/** A church's uploads live in its owner's own folder; only a file there is ever deleted. */
export function ownChurchFile(path: string, ownerId: string): boolean {
  return path.startsWith(`${ownerId}/`) && !path.includes("..");
}

/**
 * What a church's page holds once one photo or video is taken off it. The page shows the gallery, or
 * the main photo alone when there is no gallery, so removing that photo clears it too.
 */
export function withoutChurchMedia(
  shown: Entry[],
  avatar: string | null,
  path: string,
): { gallery: Entry[]; avatar: string | null } {
  return {
    gallery: shown.filter((m) => m.path !== path),
    avatar: avatar === path ? null : avatar,
  };
}
