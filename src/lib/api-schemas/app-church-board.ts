import { z } from "zod/v4";

import { JoinRequest } from "./app-church";

/** Who may run a church's board: the church itself, or a member it made a moderator. */
export type StaffRole = "owner" | "moderator";

/** The caller's part in running a church, or null when they have none. A moderator must be an accepted member. */
export function staffRole(
  ownerId: string,
  userId: string | null,
  member: { role?: string | null; status?: string | null } | null | undefined,
): StaffRole | null {
  if (!userId) return null;
  if (ownerId === userId) return "owner";
  return member?.status === "approved" && member.role === "moderator" ? "moderator" : null;
}

/** Choosing moderators and removing members stays with the church itself. */
export function managesMembers(role: StaffRole | null): boolean {
  return role === "owner";
}

/** A ministry or need someone asked to list on the church's Ministry Board. */
export const BoardRequest = z.object({
  linkId: z.uuid(),
  kind: z.enum(["ministry", "need"]),
  postId: z.uuid(),
  title: z.string(),
  body: z.string(),
  poster: z.string(),
  place: z.string(),
});

/** A prayer sent to the church's prayer wall. */
export const WallPrayer = z.object({
  id: z.uuid(),
  title: z.string(),
  body: z.string(),
  /** Null when the prayer was posted without a name. */
  author: z.string().nullable(),
  place: z.string(),
});

export const BoardMember = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.enum(["member", "moderator"]),
  since: z.iso.datetime({ offset: true }),
});

/** Everything the church and its moderators look after, in one read. */
export const ChurchBoard = z.object({
  churchName: z.string(),
  role: z.enum(["owner", "moderator"]),
  /** Ministries and needs waiting for an answer. */
  waiting: z.array(BoardRequest),
  /** Ministries and needs already on the board. */
  listed: z.array(BoardRequest),
  /** Prayers waiting for the prayer wall. */
  prayers: z.array(WallPrayer),
  /** People who asked to join. */
  requests: z.array(JoinRequest),
  members: z.array(BoardMember),
});

export const BoardDecision = z.object({
  linkId: z.uuid(),
  /** "remove" takes a listed post off the board. */
  decision: z.enum(["approve", "decline", "remove"]),
  /** With "approve": this person's later posts go straight onto the board. */
  trust: z.boolean().optional(),
});

export const MemberRoleChange = z.object({
  churchId: z.uuid(),
  memberId: z.uuid(),
  role: z.enum(["member", "moderator"]),
});

export const MemberRef = z.object({ churchId: z.uuid(), memberId: z.uuid() });

export const PrayerAction = z.object({
  id: z.uuid(),
  /** approve and decline answer a waiting prayer; hide and remove take one off the wall. */
  action: z.enum(["approve", "decline", "hide", "remove"]),
});

/** What a prayer's state allows: only a waiting prayer is approved or declined, only a posted one hidden. */
export function prayerActionFits(status: string, action: z.infer<typeof PrayerAction>["action"]): boolean {
  if (action === "approve" || action === "decline") return status === "pending";
  if (action === "hide") return status === "active";
  return true;
}

export const ChurchWall = z.object({
  prayers: z.array(WallPrayer.extend({ mine: z.boolean() })),
  /** The caller is the church or one of its moderators and may hide or remove prayers. */
  canModerate: z.boolean(),
});
