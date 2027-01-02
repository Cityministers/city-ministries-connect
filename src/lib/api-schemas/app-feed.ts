import { z } from "zod/v4";

/** One thing a neighbor posted, as the phone app lists it. */
export const AppPost = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  place: z.string(),
  author: z.string().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  verseRef: z.string().nullable(),
  verseText: z.string().nullable(),
  /** The way to minister this post was started from, so the app can draw that ministry's own icon. */
  wayId: z.string().nullable().default(null),
  /** The poster's picture, for signed-in members only; it names the post, never the member. */
  authorPhotoUrl: z.string().nullable().default(null),
  /** One of the poster's active ministry posts, which opens their page; null when they have none or posted without a name. */
  personId: z.string().nullable().default(null),
  /** The caller posted it, so nothing offers to message them about it. */
  mine: z.boolean().default(false),
  /** Posted without a name (prayers only): nothing offers to message its poster. */
  anonymous: z.boolean().default(false),
  /** How many said they are praying for it (prayers only). */
  praying: z.number().default(0),
  /** The caller is praying for it. */
  prayed: z.boolean().default(false),
  /** How many comments sit under it (prayers only). */
  comments: z.number().default(0),
});

/** Photo links name a post, never its poster's account or storage folder. */
export function postAuthorPhotoUrl(kind: "need" | "prayer", postId: string, requestUrl: string): string {
  return new URL(`/api/public/post-author-photo/${kind}/${postId}`, requestUrl).href;
}

export const AppChurch = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  place: z.string(),
  address: z.string().nullable(),
  serviceTimes: z.string().nullable(),
  phone: z.string().nullable(),
  website: z.string().nullable(),
  /** The icon the church chose for its pin on the website. */
  iconId: z.string().nullable().default(null),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
});

export function placeLabel(city: string | null, zip: string | null): string {
  return [city, zip].filter((part) => part && part.trim().length > 0).join(" ");
}
