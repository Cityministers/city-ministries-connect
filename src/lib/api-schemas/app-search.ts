import { z } from "zod/v4";

/** What a search on one of the phone app's lists looks in. */
export const SearchBy = z.enum(["any", "zip", "city", "name", "church"]);
export type SearchBy = z.infer<typeof SearchBy>;

/** Optional on every list: no search text means the whole list, as before. */
export const SearchInput = z.object({
  q: z.string().max(80).optional(),
  by: SearchBy.optional(),
});

/** Optional on the home page's lists: only what is in the caller's area. */
export const AreaInput = z.object({ zip: z.string().max(12).optional() });

/** Detail reads retain list visibility rules but are not limited to the home shelf. */
export const AreaDetailInput = AreaInput.extend({ id: z.string().min(36).max(40).optional() });

/** A typed postal code as plain letters and digits, or "" when it is too short to name an area. */
export function areaZip(zip: string | undefined): string {
  const term = (zip ?? "")
    .replace(/[^0-9a-z -]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return term.length >= 3 ? term : "";
}

/** The typed words with wildcard and quoting characters removed, so they are matched as plain text. */
export function searchTerm(q: string | undefined): string {
  return (q ?? "")
    .replace(/["\\%_*]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The filter for one list. A postal code matches from its start (972 finds 97201), everything else anywhere.
 * `names` are the title columns, `text` the longer wording searched only by "any".
 */
export function searchClause(
  term: string,
  by: SearchBy,
  columns: { names: string[]; text: string[] },
): string {
  const contains = (column: string) => `${column}.ilike."%${term}%"`;
  const zip = `zip.ilike."${term}%"`;
  if (by === "zip") return zip;
  if (by === "city") return contains("city");
  if (by === "name") return columns.names.map(contains).join(",");
  return [...columns.names, ...columns.text, "city"].map(contains).concat(zip).join(",");
}

/** The icons whose title holds the typed words, so "ride" finds every need filed under A Local Ride. */
export function waysMatching(
  term: string,
  ways: readonly { id: string; label: string }[],
): string[] {
  const words = term.toLowerCase();
  if (!words) return [];
  return ways.filter((way) => way.label.toLowerCase().includes(words)).map((way) => way.id);
}
