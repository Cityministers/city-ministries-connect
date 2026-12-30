import { z } from "zod/v4";

import { AppChurch } from "./app-feed";

/** A photo or video the church uploaded, shown above its name. */
export const ChurchMedia = z.object({ url: z.string(), kind: z.enum(["image", "video"]) });

/** A ministry or need the church listed on its Ministry Board. */
export const BoardPost = z.object({
  kind: z.enum(["ministry", "need"]),
  id: z.uuid(),
  title: z.string(),
  body: z.string(),
  author: z.string().nullable(),
  /** The way to minister a ministry was started from, for its icon. */
  wayId: z.string().nullable(),
});

/** Something given away at no cost through the church. */
export const FreeItem = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  giver: z.string().nullable(),
  /** The caller offered it, so they can mark it as taken. */
  mine: z.boolean(),
});

/** A part of a church's page that the church opens to everyone or keeps for its members. */
const Section = z.object({
  /** The church shows this part to everyone. */
  open: z.boolean(),
  /** The caller may see it: it is open, or they belong to the church. */
  visible: z.boolean(),
});

export const ChurchProfile = z.object({
  church: AppChurch,
  media: z.array(ChurchMedia),
  /** Where the caller stands with this church. */
  membership: z.enum(["none", "pending", "member", "owner"]),
  board: Section.extend({ posts: z.array(BoardPost) }),
  free: Section.extend({
    /** The caller may offer an item: the church itself and members it accepted. */
    canAdd: z.boolean(),
    items: z.array(FreeItem),
  }),
  /** People waiting for the church's answer; only counted for the church itself. */
  requests: z.number(),
});

export type Membership = z.infer<typeof ChurchProfile>["membership"];

/** Where a caller stands: the church itself, an accepted member, waiting, or a visitor. */
export function membershipOf(
  ownerId: string,
  userId: string | null,
  memberStatus: string | null | undefined,
): Membership {
  if (!userId) return "none";
  if (ownerId === userId) return "owner";
  if (memberStatus === "approved") return "member";
  return memberStatus ? "pending" : "none";
}

/** A part the church opened is seen by everyone; a closed part only by the church and its members. */
export function sectionVisible(open: boolean, membership: Membership): boolean {
  return open || membership === "owner" || membership === "member";
}

/** The uploads to show above the name: the gallery, or the church's one photo when it has no gallery. */
export function mediaPaths(
  avatar: string | null | undefined,
  gallery: unknown,
): { path: string; kind: "image" | "video" }[] {
  const items = (Array.isArray(gallery) ? gallery : [])
    .map((entry) => entry as { path?: unknown; kind?: unknown })
    .filter(
      (entry): entry is { path: string; kind: "image" | "video" } =>
        typeof entry.path === "string" && entry.path.length > 0 && (entry.kind === "image" || entry.kind === "video"),
    )
    .map((entry) => ({ path: entry.path, kind: entry.kind }));
  const seen = new Set<string>();
  const unique = items.filter((item) => !seen.has(item.path) && Boolean(seen.add(item.path)));
  if (unique.length > 0) return unique.slice(0, 12);
  return avatar ? [{ path: avatar, kind: "image" }] : [];
}

export const ChurchRef = z.object({ churchId: z.uuid() });

export const ChurchSections = z.object({
  churchId: z.uuid(),
  boardPublic: z.boolean().optional(),
  freePublic: z.boolean().optional(),
});

export const JoinRequest = z.object({
  id: z.uuid(),
  name: z.string(),
  askedAt: z.iso.datetime({ offset: true }),
});

export const JoinDecision = z.object({
  churchId: z.uuid(),
  requestId: z.uuid(),
  decision: z.enum(["approve", "decline"]),
});

export const FREE_LIMITS = { title: { min: 2, max: 60 }, description: 400 } as const;

export const NewFreeItem = z.object({
  churchId: z.uuid(),
  title: z.string().trim().min(FREE_LIMITS.title.min).max(FREE_LIMITS.title.max),
  description: z.string().trim().max(FREE_LIMITS.description).default(""),
});
