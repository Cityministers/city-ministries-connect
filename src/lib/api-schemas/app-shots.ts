import { z } from "zod/v4";

import { AreaDetailInput } from "./app-search";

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
  /** The caller's own shot that is not approved yet; only they see it. */
  waiting: z.boolean(),
  postedAt: z.iso.datetime({ offset: true }),
});
export const ShotList = z.object({ shots: z.array(Shot) });
export const ShotsInput = AreaDetailInput;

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
