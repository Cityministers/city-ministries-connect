import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/** The members the caller has blocked, read as the caller. Nobody for a signed-out visitor. */
export async function blockedBy(supabase: SupabaseClient<Database>, userId: string | null): Promise<string[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("member_blocks")
    .select("blocked_id")
    .eq("blocker_id", userId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data.map((row) => row.blocked_id);
}

/** Whether `blockerId` has blocked `otherId`. Privileged: only ever asked about a verified caller's contact. */
export async function hasBlocked(blockerId: string, otherId: string): Promise<boolean> {
  if (!blockerId || !otherId || blockerId === otherId) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("member_blocks")
    .select("id")
    .eq("blocker_id", blockerId)
    .eq("blocked_id", otherId)
    .maybeSingle();
  return Boolean(data);
}

/** Whether either of two members has blocked the other: no messages pass between them. */
export async function blockedBetween(a: string, b: string): Promise<boolean> {
  return (await hasBlocked(a, b)) || (await hasBlocked(b, a));
}
