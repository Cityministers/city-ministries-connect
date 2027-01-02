import { z } from "zod/v4";

/** One member the caller has blocked. `id` names the block, never the member. */
export const BlockedMember = z.object({
  id: z.uuid(),
  name: z.string(),
  blockedAt: z.iso.datetime({ offset: true }),
});

export const BlockedList = z.object({ members: z.array(BlockedMember) });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The owners whose posts a list must leave out, as a database "not in" list.
 * Null when nobody is blocked, so the list is read unchanged.
 */
export function exceptOwners(blockedIds: readonly string[]): string | null {
  const ids = [...new Set(blockedIds.filter((id) => UUID.test(id)))];
  return ids.length > 0 ? `(${ids.join(",")})` : null;
}

/** A member blocked through an anonymous prayer stays unnamed in the blocker's own list. */
export function blockedName(hiddenName: boolean, displayName: string | null | undefined): string {
  if (hiddenName) return "A member who posted anonymously";
  return displayName?.trim() || "A member";
}

/** The member to block, named by something they posted: a post, or an item in a church's Free section. */
export const BlockRef = z.object({ kind: z.enum(["ministry", "need", "prayer", "free", "shot"]), id: z.uuid() });
