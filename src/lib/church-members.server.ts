import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { shownMembers } from "@/lib/api-schemas/app-church";

type Db = SupabaseClient<Database>;

/** A reference for one member on one church's page: it cannot be turned back into their account. */
export async function memberRef(churchId: string, memberId: string): Promise<string> {
  const bytes = new TextEncoder().encode(`church-member:${churchId}:${memberId}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...digest.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Everyone who chose this church as their Home Church, read as the caller: nobody for a visitor,
 * and never someone the caller blocked. The Members row and its pictures both come through here.
 */
export async function homeChurchMembers(supabase: Db, userId: string | null, churchId: string) {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url")
    .eq("home_church_id", churchId)
    .order("display_name", { ascending: true })
    .order("id", { ascending: true })
    .limit(200);
  if (error) throw error;
  const { blockedBy } = await import("./blocks.server");
  return shownMembers(userId, await blockedBy(supabase, userId), data);
}
