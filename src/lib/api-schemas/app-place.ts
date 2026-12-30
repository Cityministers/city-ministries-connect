import { z } from "zod/v4";

/** What someone types to move the map: a postal code, a city, or a city and its country. */
export const PlaceInput = z.object({ q: z.string().min(2).max(120) });

export const FoundPlace = z.object({
  /** Null when no such place could be found. */
  place: z.object({ lat: z.number(), lng: z.number() }).nullable(),
});

// Names people type that the country list spells differently.
const ALIASES: Record<string, string> = {
  usa: "US",
  us: "US",
  "u.s.": "US",
  "u.s.a.": "US",
  "united states of america": "US",
  america: "US",
  uk: "GB",
  "u.k.": "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  "great britain": "GB",
  britain: "GB",
};

/**
 * Splits "Lagos, Nigeria" into the place and its country. Only a full country name after a comma counts:
 * two-letter codes are left alone, because "Portland, OR" and "Toronto, CA" would otherwise change country.
 * `named` is false when no country was typed, so the caller knows the US was assumed.
 */
export function splitPlace(
  text: string,
  countries: readonly { code: string; name: string }[],
): { query: string; country: string; named: boolean } {
  const raw = text.replace(/\s+/g, " ").trim();
  const cut = raw.lastIndexOf(",");
  if (cut > 0) {
    const last = raw
      .slice(cut + 1)
      .trim()
      .toLowerCase();
    const code =
      ALIASES[last] ?? countries.find((country) => country.name.toLowerCase() === last)?.code;
    const query = raw.slice(0, cut).trim();
    if (code && query.length >= 2) return { query, country: code, named: true };
  }
  return { query: raw, country: "US", named: false };
}
