import { z } from "zod/v4";

/** What a search on one of the phone app's lists looks in. */
export const SearchBy = z.enum(["any", "zip", "city", "name", "church", "ministry"]);
export type SearchBy = z.infer<typeof SearchBy>;

/** Optional on every list: no search text means the whole list, as before. */
export const SearchInput = z.object({
  q: z.string().max(80).optional(),
  by: SearchBy.optional(),
});

/** A full list's next page. `full` distinguishes it from a home shelf where a section needs that. */
export const PageInput = z.object({
  after: z.string().max(240).optional(),
  full: z.boolean().optional(),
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

/** The last row's sort key and unique ID, carried as a small JSON cursor. */
export function pageCursor(key: string, id: string): string {
  return JSON.stringify([key, id]);
}

/** Only a cursor this server could have written is used; an invalid one simply starts at the beginning. */
export function readPageCursor(raw: string | undefined): { key: string; id: string } | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [key, id] = parsed;
    if (
      typeof key !== "string" ||
      typeof id !== "string" ||
      key.length > 80 ||
      !/^[0-9A-Za-z:+.\-]+$/.test(key) ||
      !/^[0-9a-f-]{36}$/i.test(id)
    ) {
      return null;
    }
    return { key, id };
  } catch {
    return null;
  }
}

/** A keyset filter for `(sort key, id)`, with the ID ascending as the tie-breaker. */
export function afterClause(
  after: string | undefined,
  column: "created_at" | "updated_at" | "starts_at",
  descending: boolean,
): string {
  const cursor = readPageCursor(after);
  if (!cursor) return "";
  const operator = descending ? "lt" : "gt";
  return `${column}.${operator}.${cursor.key},and(${column}.eq.${cursor.key},id.gt.${cursor.id})`;
}

/** The next cursor, or null once the short last page arrives. */
export function nextPage<T extends { id: string }>(
  rows: readonly T[],
  limit: number,
  key: (row: T) => string,
): string | null {
  const last = rows[rows.length - 1];
  return rows.length < limit || !last ? null : pageCursor(key(last), last.id);
}
