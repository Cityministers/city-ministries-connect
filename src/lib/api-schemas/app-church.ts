import { Audience } from "./app-audience";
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
  /** A short-lived address of the item's photo, when it has one. */
  photoUrl: z.string().nullable(),
  /** Given without a name: no giver, no picture and no way to their page is sent. */
  anonymous: z.boolean().default(false),
});

/** A free item on the home page's shelf: any member's, or one from a church's open Free section. */
export const FreeListing = FreeItem.extend({
  place: z.string(),
  church: z.object({ id: z.uuid(), name: z.string() }).nullable(),
  /** The giver's profile picture, for signed-in members when the giver has one. */
  giverPhotoUrl: z.string().nullable(),
  amens: z.number(),
  /** The caller said Amen to it. */
  amened: z.boolean(),
  comments: z.number(),
  /** One of the giver's active ministry posts, which opens their page; null without one or when given anonymously. */
  personId: z.string().nullable().default(null),
});

/** Someone who chose this church as their Home Church. */
export const ChurchMember = z.object({
  /** Names this member on this church's page only; never their account. */
  ref: z.string(),
  name: z.string(),
  /** Their profile picture, when they have one. */
  photoUrl: z.string().nullable(),
  /** One of their active ministry posts, which opens their page; null when they have none. */
  personId: z.string().nullable(),
  /** The caller themselves. */
  me: z.boolean(),
});

/** Picture links name the church and a per-church reference, never the member's account. */
export function churchMemberPhotoUrl(churchId: string, ref: string, requestUrl: string): string {
  return new URL(`/api/public/church-member-photo/${churchId}/${ref}`, requestUrl).href;
}

/** Who appears in a church's Members row: nobody for a visitor, and never someone the caller blocked. */
export function shownMembers<T extends { id: string }>(
  callerId: string | null,
  blocked: readonly string[],
  members: readonly T[],
): T[] {
  if (!callerId) return [];
  return members.filter((member) => !blocked.includes(member.id));
}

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
    /** The caller may offer an item here; anyone but the church itself waits for its approval. */
    canAdd: z.boolean(),
    items: z.array(FreeItem),
    /** The caller is the church, which approves or declines what is offered on its board. */
    canApprove: z.boolean(),
    /** Items waiting for the church's approval: all of them for the church, a giver's own otherwise. */
    waiting: z.array(FreeItem),
  }),
  /** Everyone who chose this church as their Home Church; listed for signed-in members only. */
  members: z
    .object({
      /** False for a visitor, who is asked to sign in. */
      visible: z.boolean(),
      people: z.array(ChurchMember),
      /** This church is the caller's own Home Church. */
      mine: z.boolean(),
    })
    .default({ visible: false, people: [], mine: false }),
  /** People waiting for the church's answer; only counted for the church and its moderators. */
  requests: z.number(),
  /** Set when the caller helps run this church: their part, and how much is waiting on its board. */
  manage: z
    .object({ role: z.enum(["owner", "moderator"]), waiting: z.number() })
    .nullable(),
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

export const FREE_LIMITS = { title: { min: 2, max: 60 }, description: 400, photoBytes: 700_000 } as const;

export const NewFreeItem = z.object({
  /** Left out, the item is the member's own and shows to everyone; given, it sits in that church's Free section. */
  churchId: z.uuid().optional(),
  title: z.string().trim().min(FREE_LIMITS.title.min).max(FREE_LIMITS.title.max),
  description: z.string().trim().max(FREE_LIMITS.description).default(""),
  /** The photo as base64, already shrunk by the phone. Every free item needs one: no photo, no post. */
  photo: z
    .string({ error: "Add a photo of the item. A free item can't be posted without one." })
    .min(1, "Add a photo of the item. A free item can't be posted without one.")
    .max(Math.ceil(FREE_LIMITS.photoBytes / 3) * 4),
  /** The giver's name and picture stay off the item. */
  anonymous: z.boolean().optional(),
  /** Who sees it; left out, everyone. "church" puts it on the giver's Home Church board. */
  audience: Audience.optional(),
});

/** Who an item says it is from: nobody, when it was given anonymously. */
export function giverShown(anonymous: boolean, name: string | null | undefined): string | null {
  return anonymous ? null : (name ?? null);
}

/** The kind of picture these bytes are, read from their first bytes; null for anything that is not a photo. */
export function photoType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const starts = (at: number, ...sig: number[]) => sig.every((b, i) => bytes[at + i] === b);
  if (starts(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0, 0x52, 0x49, 0x46, 0x46) && starts(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** A photo is shown only from its giver's own folder, so an item can never point at someone else's upload. */
export function ownPhoto(path: string | null | undefined, ownerId: string): string | null {
  return path && path.startsWith(`${ownerId}/`) && !path.includes("..") ? path : null;
}

/** An item on a church's board waits for the church's approval; the church's own and community items list at once. */
export function freeStartsAs(churchOwnerId: string | null, giverId: string): "active" | "pending" {
  return churchOwnerId === null || churchOwnerId === giverId ? "active" : "pending";
}

export const FreeDecision = z.object({ id: z.uuid(), decision: z.enum(["approve", "decline"]) });
