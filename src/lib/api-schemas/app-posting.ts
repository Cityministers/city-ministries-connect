import { z } from "zod/v4";

import { Audience } from "./app-audience";

/** The limits the website's own posting forms use, shared so the phone app can never post what the site would refuse. */
export const LIMITS = {
  title: { min: 2, max: 24 },
  prayerTitle: { min: 2, max: 60 },
  description: { min: 10, max: 400 },
  prayer: { min: 5, max: 1000 },
  city: 80,
  zip: 20,
  name: { min: 2, max: 60 },
} as const;

const City = z.string().trim().max(LIMITS.city).default("");
const Zip = z
  .string()
  .trim()
  .max(LIMITS.zip)
  .refine((value) => !value || /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u.test(value), "Enter a valid postal code.")
  .default("");
const Title = z.string().trim().min(LIMITS.title.min).max(LIMITS.title.max);
const Description = z.string().trim().min(LIMITS.description.min).max(LIMITS.description.max);

export const NewMinistry = z.object({
  title: Title,
  description: Description,
  city: City,
  zip: Zip,
  /** One of the 30 ways to minister; left out for "something else". */
  wayId: z.string().trim().max(80).optional(),
  verseRef: z.string().trim().max(60).optional(),
  verseText: z.string().trim().max(600).optional(),
  /** Who sees it; left out, everyone. */
  audience: Audience.optional(),
});

export const NewNeed = z.object({
  title: Title,
  description: Description,
  city: City,
  zip: Zip,
  /** The icon the need is filed under: one of the ways to minister. The app's form requires it. */
  wayId: z.string().trim().max(80).optional(),
  /** Who sees it; left out, everyone. */
  audience: Audience.optional(),
});

/** A need is filed only under an icon from the list; anything else is refused rather than stored. */
export function needIcon(wayId: string | undefined, known: readonly string[]): string | null | undefined {
  if (!wayId) return null;
  return known.includes(wayId) ? wayId : undefined;
}

export const NewPrayer = z.object({
  title: z.string().trim().min(LIMITS.prayerTitle.min).max(LIMITS.prayerTitle.max),
  body: z.string().trim().min(LIMITS.prayer.min).max(LIMITS.prayer.max),
  city: City,
  zip: Zip,
  anonymous: z.boolean().default(false),
  /** A prayer sent to a church's prayer wall; it waits for that church's moderators. */
  churchId: z.uuid().optional(),
  /** Who sees it; left out, everyone. A prayer sent to a church's wall ignores it. */
  audience: Audience.optional(),
});

export const Created = z.object({
  id: z.string(),
  /** True when the post waits for a church's moderators before anyone else sees it. */
  pending: z.boolean(),
});

/** A city of two letters or a postal code of three is enough to place a post. */
export function hasPlace(city: string, zip: string): boolean {
  return city.trim().length >= 2 || zip.trim().length >= 3;
}

/** A prayer sent to a church waits for its moderators; one for the map goes up at once. */
export function prayerStatus(churchId: string | null | undefined): "pending" | "active" {
  return churchId ? "pending" : "active";
}

/** An anonymous prayer never carries its author's name. */
export function prayerAuthor(anonymous: boolean, name: string | null | undefined): string | null {
  return anonymous ? null : (name ?? null);
}

export const MyPost = z.object({
  id: z.string(),
  kind: z.enum(["ministry", "need", "prayer"]),
  title: z.string(),
  body: z.string(),
  city: z.string(),
  zip: z.string(),
  /** active, pending (waiting for a church), met (a need that was met) or hidden. */
  status: z.string(),
  wayId: z.string().nullable(),
  verseRef: z.string().nullable(),
  verseText: z.string().nullable(),
});

/** The length limits for the title and words of one kind of post; a prayer has its own. */
export function editLimits(kind: "ministry" | "need" | "prayer") {
  return kind === "prayer"
    ? { title: LIMITS.prayerTitle, description: LIMITS.prayer }
    : { title: LIMITS.title, description: LIMITS.description };
}

const within = (value: string, limit: { min: number; max: number }) =>
  value.length >= limit.min && value.length <= limit.max;

/** A prayer edit changes its title and words only: its place, church and name choice stay. */
export const EditMyPost = z
  .object({
    kind: z.enum(["ministry", "need", "prayer"]),
    id: z.uuid(),
    title: z.string().trim().max(LIMITS.prayerTitle.max),
    description: z.string().trim().max(LIMITS.prayer.max),
    city: City,
    zip: Zip,
  })
  .refine((post) => within(post.title, editLimits(post.kind).title), {
    path: ["title"],
    message: "The title is too short or too long.",
  })
  .refine((post) => within(post.description, editLimits(post.kind).description), {
    path: ["description"],
    message: "The words are too short or too long.",
  });

export const MyPostRef = z.object({ kind: z.enum(["ministry", "need", "prayer"]), id: z.uuid() });

export const Me = z.object({
  id: z.string(),
  email: z.string(),
  /** Posting a need requires a confirmed email, as on the website. */
  emailConfirmed: z.boolean(),
  name: z.string(),
  city: z.string(),
  zip: z.string(),
  /** False until the member has given their name and place once. */
  onboarded: z.boolean(),
  /** A short-lived address for the member's own profile picture. */
  photoUrl: z.string().nullable().default(null),
});

/** Same ceiling as every other photo the phone sends inside a request. */
export const MY_PHOTO_BYTES = 700_000;

export const NewMyPhoto = z.object({
  /** The picture as base64, already shrunk by the phone. */
  photo: z.string().min(1, "Choose a photo.").max(Math.ceil(MY_PHOTO_BYTES / 3) * 4),
});

export const EditMe = z.object({
  name: z.string().trim().min(LIMITS.name.min).max(LIMITS.name.max),
  city: City,
  zip: Zip,
});

/** The website's church registration limits. */
export const CHURCH_LIMITS = {
  name: { min: 2, max: 60 },
  description: 600,
  address: 160,
  serviceTimes: 200,
  phone: 40,
  website: 200,
} as const;

/** A church registered from the phone app: the same fields as the website's Add a church page. */
export const NewChurch = z.object({
  name: z.string().trim().min(CHURCH_LIMITS.name.min).max(CHURCH_LIMITS.name.max),
  description: z.string().trim().max(CHURCH_LIMITS.description).default(""),
  address: z.string().trim().max(CHURCH_LIMITS.address).default(""),
  city: City,
  /** A church is a real building: its postal code is required. */
  zip: Zip.refine((value) => value.length >= 3, "Enter a postal code."),
  serviceTimes: z.string().trim().max(CHURCH_LIMITS.serviceTimes).default(""),
  phone: z.string().trim().max(CHURCH_LIMITS.phone).default(""),
  website: z.string().trim().max(CHURCH_LIMITS.website).default(""),
});

export const REPORT_LIMITS = { details: { min: 10, max: 2000 } } as const;

/** Why a member is reporting a post; the label is what the review team reads. */
export const REPORT_REASONS = {
  unsafe: "Unsafe or harmful",
  harassment: "Harassment or hate",
  scam: "Scam or asking for money",
  spam: "Spam or not a real post",
  other: "Something else",
} as const;

export const NewReport = z.object({
  /** "free" is a free item; "comment" is a comment on a community event; "freeComment" one on a free item; "shot" a neighborhood video; "shotComment" a comment on one. */
  kind: z.enum(["ministry", "need", "prayer", "free", "comment", "freeComment", "shot", "shotComment", "heartNote", "prayerComment"]),
  id: z.uuid(),
  reason: z.enum(["unsafe", "harassment", "scam", "spam", "other"]),
  details: z.string().trim().min(REPORT_LIMITS.details.min).max(REPORT_LIMITS.details.max),
});

/** Where a report is filed: the review list knows needs and ministries by type; a prayer is filed as "other" and named in the details. */
export function reportTarget(
  kind: "ministry" | "need" | "prayer" | "free" | "comment" | "freeComment" | "shot" | "shotComment" | "heartNote" | "prayerComment",
): "ministry" | "need" | "other" {
  return kind === "ministry" || kind === "need" ? kind : "other";
}

export const MESSAGE_LIMITS = { message: { min: 10, max: 2000 } } as const;

/** A note to the City Ministers team from the app's menu; the label is what the review team reads. */
export const MESSAGE_TOPICS = {
  contact: "Contact message from the app",
  problem: "Problem reported from the app",
} as const;

export const NewTeamMessage = z.object({
  topic: z.enum(["contact", "problem"]),
  message: z.string().trim().min(MESSAGE_LIMITS.message.min).max(MESSAGE_LIMITS.message.max),
});
