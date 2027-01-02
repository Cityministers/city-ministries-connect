import { z } from "zod/v4";

/** Who a new post is for: everyone, the poster's Home Church only, or only the poster's own profile. */
export const Audience = z.enum(["public", "church", "profile"]);
export type Audience = z.infer<typeof Audience>;

/** An event belongs to a church, so it is for everyone or for that church's people. */
export const EventAudience = z.enum(["public", "church"]);

/**
 * Where a post goes. Left out, a post is public, as every post was before the choice existed.
 * A church-only post needs a Home Church; without one there is nobody to show it to, so null.
 */
export function audiencePlan(
  audience: Audience | undefined,
  homeChurchId: string | null,
): { audience: Audience; churchId: string | null } | null {
  if (!audience || audience === "public") return { audience: "public", churchId: null };
  if (audience === "profile") return { audience: "profile", churchId: null };
  return homeChurchId ? { audience: "church", churchId: homeChurchId } : null;
}

/** A prayer kept to a profile sits under its poster's name, so it cannot also be anonymous. */
export function prayerAnonymous(audience: Audience, anonymous: boolean): boolean {
  return audience === "profile" ? false : anonymous;
}

/** One post a member keeps on their own profile only. */
export const ProfilePost = z.object({
  id: z.string(),
  kind: z.enum(["ministry", "need", "prayer", "free", "event"]),
  title: z.string(),
  body: z.string(),
  place: z.string(),
  wayId: z.string().nullable(),
  photoUrl: z.string().nullable(),
  /** A personal event's start and the time zone it was written in. */
  startsAt: z.string().nullable(),
  timeZone: z.string().nullable(),
  venue: z.string().nullable(),
});

/** An event a member keeps on their own profile: the fields of a church's event, without the church. */
export const ProfileEventInput = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  localTime: z.string().max(40),
  timeZone: z.string().max(80),
  venue: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  zip: z.string().trim().min(1).max(20),
});
