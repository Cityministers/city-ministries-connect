import { z } from "zod/v4";

/** What members can say under a free item, the same room as under an event. */
export const FREE_COMMENT = { min: 1, max: 600 } as const;

export const FreeAmen = z.object({ id: z.uuid(), on: z.boolean() });
export const FreeAmens = z.object({ amens: z.number(), amened: z.boolean() });

export const FreeComment = z.object({
  id: z.uuid(),
  author: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  /** The caller wrote it. */
  mine: z.boolean(),
  /** The caller may remove it: its writer, or the item's giver. */
  canRemove: z.boolean(),
  /** One of the writer's active ministry posts, which opens their page; null when they have none. */
  personId: z.string().nullable().default(null),
});
export const NewFreeComment = z.object({
  id: z.uuid(),
  body: z.string().trim().min(FREE_COMMENT.min).max(FREE_COMMENT.max),
});
export const FreeContact = z.object({ id: z.uuid(), body: z.string().trim().min(1).max(1000) });

/** Photo links name a free item, never its giver's account or storage folder. */
export function giverPhotoUrl(itemId: string, requestUrl: string): string {
  return new URL(`/api/public/free-giver-photo/${itemId}`, requestUrl).href;
}
