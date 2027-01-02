import { z } from "zod/v4";

import { AreaDetailInput, PageInput, SearchInput } from "./app-search";

/** A shot is one of the website's neighborhood videos: a member's short video, shown once it is approved. */
export const SHOT_LIMITS = {
  title: { min: 3, max: 120 },
  description: 1200,
  /** The website's own rule: between one and three minutes. */
  seconds: { min: 60, max: 180 },
  videoBytes: 50 * 1024 * 1024,
  coverBytes: 300_000,
  /** How many shots one member may have waiting for approval. */
  waiting: 5,
  shelf: 30,
} as const;

export const ShotKind = z.enum(["tour", "concern"]);

export const Shot = z.object({
  id: z.uuid(),
  kind: ShotKind,
  title: z.string(),
  description: z.string(),
  place: z.string(),
  /** Null for a visitor, who does not see members' names. */
  author: z.string().nullable(),
  seconds: z.number(),
  coverUrl: z.string().nullable(),
  videoUrl: z.string().nullable(),
  mine: z.boolean(),
  /** One of the poster's active ministry posts, which opens their page; null when they have none. */
  personId: z.string().nullable().default(null),
  /** The caller's own shot that is not approved yet; only they see it. */
  waiting: z.boolean(),
  postedAt: z.iso.datetime({ offset: true }),
  /** The poster's picture, for signed-in members only; it names the shot, never the member. */
  authorPhotoUrl: z.string().nullable(),
  amens: z.number(),
  /** The caller said Amen. */
  amened: z.boolean(),
  comments: z.number(),
  /** False for a video that lives on its poster's profile only. */
  onHome: z.boolean(),
});
export const ShotList = z.object({
  shots: z.array(Shot),
  /** The next page of stories, when there is one. */
  next: z.string().nullable().optional(),
});
export const ShotsInput = AreaDetailInput.extend({
  ...SearchInput.shape,
  ...PageInput.shape,
  /** One of a member's active ministry posts: lists that member's approved videos, as their profile does. */
  person: z.string().min(36).max(40).optional(),
});

/** What members can say under a shot, the same room as under a free item. */
export const SHOT_COMMENT = { min: 1, max: 600 } as const;
export const ShotAmen = z.object({ id: z.uuid(), on: z.boolean() });
export const ShotAmens = z.object({ amens: z.number(), amened: z.boolean() });
export const ShotComment = z.object({
  id: z.uuid(),
  author: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  /** The caller wrote it. */
  mine: z.boolean(),
  /** The caller may remove it: its writer, or the shot's poster. */
  canRemove: z.boolean(),
  /** One of the writer's active ministry posts, which opens their page; null when they have none. */
  personId: z.string().nullable().default(null),
});
export const NewShotComment = z.object({
  id: z.uuid(),
  body: z.string().trim().min(SHOT_COMMENT.min).max(SHOT_COMMENT.max),
});
export const ShotContact = z.object({ id: z.uuid(), body: z.string().trim().min(1).max(1000) });

/** Photo links name a shot, never its poster's account or storage folder. */
export function shotAuthorPhotoUrl(shotId: string, requestUrl: string): string {
  return new URL(`/api/public/shot-author-photo/${shotId}`, requestUrl).href;
}

/** Whether a shot belongs in the home row: only one its poster chose to show there. */
export function showsOnHome(onHome: boolean | undefined): boolean {
  return onHome !== false;
}

export const NewShotUpload = z.object({ type: z.enum(["video/mp4", "video/quicktime"]) });

export const NewShot = z.object({
  /** The name the server gave the upload. */
  uploadId: z.string().regex(/^[0-9a-f-]{36}\.(mp4|mov)$/),
  kind: ShotKind,
  title: z.string().trim().min(SHOT_LIMITS.title.min).max(SHOT_LIMITS.title.max),
  description: z.string().trim().max(SHOT_LIMITS.description).optional(),
  city: z.string().trim().max(120).optional(),
  zip: z.string().trim().max(20).optional(),
  seconds: z.number().int().min(SHOT_LIMITS.seconds.min).max(SHOT_LIMITS.seconds.max),
  /** Left out or true: also in the home row. False: on the poster's profile only. */
  onHome: z.boolean().optional(),
  /** Up to three stills from the video as base64 JPEG, looked at before the video is shown. */
  frames: z.array(z.string().max(400_000)).max(3).optional(),
  /** A still from the video as base64 JPEG, when the phone could make one. */
  cover: z
    .string()
    .max(Math.ceil(SHOT_LIMITS.coverBytes / 3) * 4)
    .optional(),
});

/** A city of two letters or a postal code of three is enough to place a shot. */
export function shotHasPlace(city: string | undefined, zip: string | undefined): boolean {
  return (city ?? "").trim().length >= 2 || (zip ?? "").trim().length >= 3;
}

/** Whether a stored file sits in this member's own folder, the only place their shots may live. */
export function ownShotFile(path: string | null | undefined, userId: string): path is string {
  return Boolean(path) && path!.split("/").length === 2 && path!.startsWith(`${userId}/`);
}
