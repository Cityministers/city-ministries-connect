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
