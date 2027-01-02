/** The website's posting limits (src/lib/api-schemas/app-posting.ts), so a form says what is wrong before sending. */
export const limits = {
  title: { min: 2, max: 24 },
  prayerTitle: { min: 2, max: 60 },
  description: { min: 10, max: 400 },
  prayer: { min: 5, max: 1000 },
  city: 80,
  zip: 20,
  name: { min: 2, max: 60 },
} as const;

/** A city of two letters or a postal code of three is enough to place a post. */
export function hasPlace(city: string, zip: string): boolean {
  return city.trim().length >= 2 || zip.trim().length >= 3;
}

/** The website's church registration limits (CHURCH_LIMITS in the same file). */
export const churchLimits = {
  name: { min: 2, max: 60 },
  description: 600,
  address: 160,
  serviceTimes: 200,
  phone: 40,
  website: 200,
} as const;

export const reportLimits = { details: { min: 10, max: 2000 } } as const;

/** Why a post is being reported, in the order people pick them. */
export const reportReasons = [
  { id: "unsafe", label: "Unsafe or harmful" },
  { id: "harassment", label: "Harassment or hate" },
  { id: "scam", label: "Scam or asking for money" },
  { id: "spam", label: "Spam or not a real post" },
  { id: "other", label: "Something else" },
] as const;

/** A note to the City Ministers team from the menu (Contact, Report a problem). */
export const messageLimits = { message: { min: 10, max: 2000 } } as const;

/** A free item, a member's own or in a church's Free section (FREE_LIMITS in src/lib/api-schemas/app-church.ts). */
export const freeLimits = {
  title: { min: 2, max: 60 },
  description: 400,
  photoBytes: 700_000,
} as const;

/** One message to another member; the website's own limit. */
export const chatLimits = { body: { min: 1, max: 1000 } } as const;
/** What a message with only a photo or a video says (MEDIA_WORDS in src/lib/api-schemas/app-people.ts). */
export const mediaWords = { photo: "Sent a photo", video: "Sent a video" } as const;

/** Photos, videos and comments on a community event (EVENT_LIMITS in src/lib/api-schemas/app-events.ts). */
export const eventLimits = {
  media: 8,
  videos: 2,
  videoBytes: 50 * 1024 * 1024,
  comment: { min: 1, max: 600 },
} as const;

/** A shot: a neighborhood video (SHOT_LIMITS in src/lib/api-schemas/app-shots.ts). */
export const shotLimits = {
  title: { min: 3, max: 120 },
  description: 1200,
  seconds: { min: 60, max: 180 },
  coverBytes: 300_000,
} as const;

/** Photos and videos above a church's name (CHURCH_MEDIA in src/lib/api-schemas/app-church-edit.ts). */
export const churchMediaLimits = { items: 8, videos: 2 } as const;

/** A comment under a prayer; mirrors `PRAYER_COMMENT` on the server. */
export const prayerLimits = { comment: { min: 1, max: 500 } } as const;
