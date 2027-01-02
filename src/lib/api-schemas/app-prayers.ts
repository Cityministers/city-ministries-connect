import { z } from "zod/v4";

export const PRAYER_COMMENT = { min: 1, max: 500 } as const;

/** "Praying" on a prayer: the same count the website shows as likes. */
export const PrayerPraying = z.object({ id: z.uuid(), on: z.boolean() });
export const PrayerPrayings = z.object({ praying: z.number(), prayed: z.boolean() });

export const PrayerComment = z.object({
  id: z.uuid(),
  author: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  /** The caller wrote it. */
  mine: z.boolean(),
  /** The caller may remove it: its writer, or whoever posted the prayer. */
  canRemove: z.boolean(),
  /** One of the writer's active ministry posts, which opens their page. */
  personId: z.string().nullable().default(null),
});
export const NewPrayerComment = z.object({
  id: z.uuid(),
  body: z.string().trim().min(PRAYER_COMMENT.min).max(PRAYER_COMMENT.max),
});

/** What is said in place of a name on a prayer posted without one. */
export const ANONYMOUS_PRAYER = "Someone praying";

/**
 * Whether a prayer's poster can be messaged: never your own, and never one posted without a
 * name, because the conversation would show who posted it.
 */
export function canMessagePrayer(prayer: { anonymous: boolean; mine: boolean }): boolean {
  return !prayer.anonymous && !prayer.mine;
}

/** Whether "Praying" is offered: on anyone's prayer but your own. */
export function canPrayFor(prayer: { mine: boolean }): boolean {
  return !prayer.mine;
}

/** How a comment's writer is named: the prayer's own poster stays nameless on a prayer posted without a name. */
export function commentAuthor(
  prayer: { anonymous: boolean; ownerId: string },
  authorId: string,
  name: string | null | undefined,
): string {
  if (prayer.anonymous && authorId === prayer.ownerId) return ANONYMOUS_PRAYER;
  return name?.trim() || "A neighbor";
}
