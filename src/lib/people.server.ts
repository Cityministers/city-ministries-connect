import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";

import { friendState, type Ties } from "./api-schemas/app-people";

type Db = SupabaseClient<Database>;

/** The website link a friend notice carries; the app opens its Friends page for it. */
export const FRIENDS_LINK = "/profile?friends=1";

/** The member behind an active ministry post, read as the caller. Null when the post is gone. */
export async function ministerOwner(supabase: Db, postId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("user_ministries")
    .select("owner_id")
    .eq("id", postId)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  return data?.owner_id ?? null;
}

const between = (a: string, b: string) =>
  `and(requester_id.eq.${a},recipient_id.eq.${b}),and(requester_id.eq.${b},recipient_id.eq.${a})`;

/** The tie between the caller and another member, read as the caller. */
export async function friendTie(supabase: Db, me: string, other: string) {
  const { data, error } = await supabase
    .from("friend_requests")
    .select("id, requester_id, recipient_id, status")
    .or(between(me, other))
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** What the caller has done on a member's page, and how many Amens that member has. */
export async function tiesFor(
  supabase: Db,
  me: string | null,
  ownerId: string,
): Promise<z.infer<typeof Ties>> {
  // The count spans every member's Amen, which no single member may read row by row.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { count } = await supabaseAdmin
    .from("member_amens")
    .select("id", { count: "exact", head: true })
    .eq("member_id", ownerId);
  const amens = count ?? 0;
  if (!me) return { amens, amened: false, following: false, friend: "none", self: false };
  if (me === ownerId) return { amens, amened: false, following: false, friend: "none", self: true };
  const [amen, follow, tie] = await Promise.all([
    supabase
      .from("member_amens")
      .select("id")
      .eq("giver_id", me)
      .eq("member_id", ownerId)
      .maybeSingle(),
    supabase
      .from("follows")
      .select("id")
      .eq("user_id", me)
      .eq("target_type", "user")
      .eq("target_id", ownerId)
      .limit(1)
      .maybeSingle(),
    friendTie(supabase, me, ownerId),
  ]);
  return {
    amens,
    amened: Boolean(amen.data),
    following: Boolean(follow.data),
    friend: friendState(tie, me),
    self: false,
  };
}

/** A block ends everything between two members: friendship, requests, follows and Amens, both ways. */
export async function severTies(a: string, b: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await Promise.all([
    supabaseAdmin.from("friend_requests").delete().or(between(a, b)),
    supabaseAdmin
      .from("follows")
      .delete()
      .eq("target_type", "user")
      .eq("user_id", a)
      .eq("target_id", b),
    supabaseAdmin
      .from("follows")
      .delete()
      .eq("target_type", "user")
      .eq("user_id", b)
      .eq("target_id", a),
    supabaseAdmin.from("member_amens").delete().eq("giver_id", a).eq("member_id", b),
    supabaseAdmin.from("member_amens").delete().eq("giver_id", b).eq("member_id", a),
  ]);
}
