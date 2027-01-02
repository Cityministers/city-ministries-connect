import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

type Db = SupabaseClient<Database>;

export type OpenPrayer = { id: string; ownerId: string; anonymous: boolean; title: string };

/** The prayer as the caller may see it: listed, and not from someone they blocked. */
export async function openPrayer(supabase: Db, userId: string | null, id: string): Promise<OpenPrayer | null> {
  const { data, error } = await supabase
    .from("prayers")
    .select("id, owner_id, anonymous, short_title")
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { blockedBy } = await import("./blocks.server");
  if ((await blockedBy(supabase, userId)).includes(data.owner_id)) return null;
  return { id: data.id, ownerId: data.owner_id, anonymous: data.anonymous, title: data.short_title ?? "" };
}

/** Every matching row's post id, read a page at a time so a busy board is never cut short. */
async function postIds(table: "post_reactions" | "post_comments", ids: string[]): Promise<string[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const out: string[] = [];
  for (let from = 0; ; ) {
    const { data, error } = await supabaseAdmin
      .from(table)
      .select("post_id")
      .eq("post_type", "prayer")
      .in("post_id", ids)
      .order("id", { ascending: true })
      .range(from, from + 999);
    if (error) throw error;
    out.push(...data.map((row) => row.post_id));
    if (data.length === 0) break;
    from += data.length;
  }
  return out;
}

/** How many are praying for, and have commented on, each of these prayers: the website's own counts. */
export async function prayerCounts(ids: string[]): Promise<Map<string, { praying: number; comments: number }>> {
  const counts = new Map<string, { praying: number; comments: number }>();
  if (ids.length === 0) return counts;
  const [praying, comments] = await Promise.all([postIds("post_reactions", ids), postIds("post_comments", ids)]);
  const at = (id: string) => counts.get(id) ?? counts.set(id, { praying: 0, comments: 0 }).get(id)!;
  for (const id of praying) at(id).praying++;
  for (const id of comments) at(id).comments++;
  return counts;
}

/** Which of these prayers the caller is praying for. */
export async function prayedBy(supabase: Db, userId: string | null, ids: string[]): Promise<Set<string>> {
  if (!userId || ids.length === 0) return new Set();
  const { data, error } = await supabase
    .from("post_reactions")
    .select("post_id")
    .eq("user_id", userId)
    .eq("post_type", "prayer")
    .in("post_id", ids);
  if (error) throw error;
  return new Set(data.map((row) => row.post_id));
}
