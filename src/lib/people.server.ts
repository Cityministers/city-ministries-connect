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

const MEMBER_REF = /^u\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const POST_REF = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** How the app names a member who has no ministry posted: only ever handed to a caller who can read their profile. */
export const memberRef = (ownerId: string) => `u.${ownerId}`;

/**
 * The member a person's page is about, read as the caller. The page is named by one of their
 * active ministry posts, or by a member reference for someone with no ministry posted; a member
 * reference resolves only for a caller who may read that profile. Null when there is no one to show.
 */
export async function personOwner(supabase: Db, ref: string): Promise<string | null> {
  const member = MEMBER_REF.exec(ref)?.[1];
  if (!member) return POST_REF.test(ref) ? ministerOwner(supabase, ref) : null;
  const { data, error } = await supabase.from("profiles").select("id").eq("id", member).maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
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

/**
 * For each of these members, the way the app opens their page: one of their active ministry
 * posts, or a member reference when they have none and the caller may read their profile.
 */
export async function personRefs(supabase: Db, ownerIds: string[]): Promise<Map<string, string>> {
  const refs = new Map<string, string>();
  const ids = [...new Set(ownerIds)];
  if (ids.length === 0) return refs;
  const { data } = await supabase
    .from("user_ministries")
    .select("id, owner_id")
    .in("owner_id", ids)
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(1000);
  for (const row of data ?? []) if (!refs.has(row.owner_id)) refs.set(row.owner_id, row.id);
  const rest = ids.filter((id) => !refs.has(id));
  if (rest.length > 0) {
    // Read as the caller: a visitor reads no profiles, so gets no way to a member's page.
    const { data: readable } = await supabase.from("profiles").select("id").in("id", rest);
    for (const row of readable ?? []) refs.set(row.id, memberRef(row.id));
  }
  return refs;
}

/**
 * Who posted each of these posts, as the phone shows it: name, picture (signed-in members only)
 * and the way to their page. A post made without a name carries none of the three.
 */
export async function postAuthors(
  supabase: Db,
  userId: string | null,
  requestUrl: string,
  kind: "ministry" | "need" | "prayer",
  rows: { id: string; owner_id: string; anonymous?: boolean | null }[],
): Promise<Map<string, { author: string | null; authorPhotoUrl: string | null; personId: string | null; mine: boolean }>> {
  const named = rows.filter((row) => !row.anonymous);
  const ownerIds = [...new Set(named.map((row) => row.owner_id))];
  const [{ data: profiles }, refs] = await Promise.all([
    ownerIds.length
      ? supabase.from("profiles").select("id, display_name, avatar_url").in("id", ownerIds)
      : Promise.resolve({ data: [] as { id: string; display_name: string | null; avatar_url: string | null }[] }),
    kind === "ministry" ? Promise.resolve(new Map<string, string>()) : personRefs(supabase, ownerIds),
  ]);
  const { ministerPhotoUrl, ownAvatarPath } = await import("./api-schemas/app-ministers");
  const { postAuthorPhotoUrl } = await import("./api-schemas/app-feed");
  const byOwner = new Map((profiles ?? []).map((p) => [p.id, p]));
  const out = new Map<string, { author: string | null; authorPhotoUrl: string | null; personId: string | null; mine: boolean }>();
  for (const row of rows) {
    const profile = row.anonymous ? undefined : byOwner.get(row.owner_id);
    const faced = Boolean(userId && profile && ownAvatarPath(profile.id, profile.avatar_url));
    out.set(row.id, {
      author: profile?.display_name ?? null,
      authorPhotoUrl: !faced
        ? null
        : kind === "ministry"
          ? ministerPhotoUrl(row.id, requestUrl)
          : postAuthorPhotoUrl(kind, row.id, requestUrl),
      mine: row.owner_id === userId,
      personId: row.anonymous ? null : kind === "ministry" ? row.id : (refs.get(row.owner_id) ?? null),
    });
  }
  return out;
}
