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
});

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
