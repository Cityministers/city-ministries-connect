import { z } from "zod/v4";

/** One thing a person offers: the ministry post it opens and the icon it is filed under. */
export const Offer = z.object({
  id: z.uuid(),
  title: z.string(),
  wayId: z.string().nullable(),
});

/**
 * A person's page. `id` is their newest ministry post, or the member reference the page was
 * opened under when they have no ministry posted (then `offers` is empty).
 * Name and photo are null for a caller who may not read member profiles (a signed-out visitor).
 */
export const Minister = z.object({
  id: z.string(),
  name: z.string().nullable(),
  photoUrl: z.string().nullable(),
  place: z.string(),
  offers: z.array(Offer),
});

export const MinisterList = z.object({
  people: z.array(Minister),
  /** The next page of people, when there is one. */
  next: z.string().nullable().optional(),
});

export const MINISTER_LIMITS = { people: 20, offers: 6 } as const;

/** Photo links identify a public ministry entry, not an account or its storage folder. */
export function ministerPhotoUrl(postId: string, requestUrl: string): string {
  return new URL(`/api/public/minister-photo/${postId}`, requestUrl).href;
}

type Row = { id: string; owner_id: string; title: string; icon_id: string | null; place: string };

/**
 * Turns ministries (newest first) into people (most recently active first), each with what they
 * offer. A person's place is the place of their newest ministry that has one.
 */
export function groupByOwner(rows: readonly Row[]) {
  const people = new Map<
    string,
    { id: string; ownerId: string; place: string; offers: z.infer<typeof Offer>[] }
  >();
  for (const row of rows) {
    let person = people.get(row.owner_id);
    if (!person) {
      if (people.size >= MINISTER_LIMITS.people) continue;
      person = { id: row.id, ownerId: row.owner_id, place: row.place, offers: [] };
      people.set(row.owner_id, person);
    }
    if (!person.place) person.place = row.place;
    if (person.offers.length < MINISTER_LIMITS.offers) {
      person.offers.push({ id: row.id, title: row.title, wayId: row.icon_id });
    }
  }
  return [...people.values()];
}

/**
 * A member's profile picture as a path in their own storage folder, or null. Older rows hold a
 * full address; anything outside the member's own folder is never signed.
 */
export function ownAvatarPath(ownerId: string, stored: string | null | undefined): string | null {
  let path = stored?.trim() ?? "";
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) {
    const marker = "/ministry-avatars/";
    const start = path.indexOf(marker);
    if (start < 0) return null;
    try {
      path = decodeURIComponent(path.slice(start + marker.length).split("?")[0] ?? "");
    } catch {
      return null;
    }
  }
  if (!path.startsWith(`${ownerId}/`) || path.includes("..")) return null;
  return path;
}
