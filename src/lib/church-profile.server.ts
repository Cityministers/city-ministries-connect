import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

type Client = SupabaseClient<Database>;

/**
 * Week-long addresses for a church's own uploads, which it chose to show on its public page.
 * Privileged only for the signing: the paths come from the church's public row.
 */
export async function signChurchMedia(paths: string[]): Promise<Map<string, string>> {
  const urlByPath = new Map<string, string>();
  const wanted = paths.filter((path) => path.length > 0);
  if (wanted.length === 0) return urlByPath;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: signed } = await supabaseAdmin.storage
    .from("ministry-avatars")
    .createSignedUrls(wanted, 60 * 60 * 24 * 7);
  for (const s of signed ?? []) {
    if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
  }
  return urlByPath;
}

/**
 * A member asks to join a church; the church is told once. The website and the phone app both
 * end here. Asking again changes nothing.
 */
export async function requestToJoinChurch(
  supabase: Client,
  userId: string,
  churchId: string,
): Promise<"pending" | "approved" | "owner" | "missing"> {
  const { data: church } = await supabase
    .from("churches")
    .select("owner_id, name")
    .eq("id", churchId)
    .maybeSingle();
  if (!church) return "missing";
  if (church.owner_id === userId) return "owner";

  const { data: existing } = await supabase
    .from("church_members")
    .select("id, status")
    .eq("church_id", churchId)
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) return existing.status === "approved" ? "approved" : "pending";

  const { error } = await supabase
    .from("church_members")
    .insert({ church_id: churchId, user_id: userId, added_by: null, status: "pending" });
  // Two taps at once: the first request stands.
  if (error && error.code !== "23505") throw new Error(error.message);

  if (!error) {
    // Skipped when the church's owner has blocked this member.
    const { notifyUser } = await import("./social.server");
    await notifyUser({
      userId: church.owner_id,
      actorId: userId,
      kind: "church_post",
      title: "Someone asked to join your church",
      body: `A neighbor wants to be listed as part of ${church.name}.`,
      link: `/church-board/${churchId}`,
    });
  }
  return "pending";
}

/** The church says yes or no to someone who asked to join. Only the church's owner may. */
export async function decideJoinRequest(
  supabase: Client,
  userId: string,
  input: { churchId: string; requestId: string; approve: boolean },
): Promise<"done" | "not-owner" | "gone"> {
  const { data: church } = await supabase
    .from("churches")
    .select("owner_id, name")
    .eq("id", input.churchId)
    .maybeSingle();
  if (!church || church.owner_id !== userId) return "not-owner";

  const { data: row } = await supabase
    .from("church_members")
    .select("id, user_id")
    .eq("id", input.requestId)
    .eq("church_id", input.churchId)
    .maybeSingle();
  if (!row) return "gone";

  if (!input.approve) {
    const { error } = await supabase
      .from("church_members")
      .delete()
      .eq("id", input.requestId)
      .eq("church_id", input.churchId);
    if (error) throw new Error(error.message);
    return "done";
  }

  const { error } = await supabase
    .from("church_members")
    .update({ status: "approved" })
    .eq("id", input.requestId)
    .eq("church_id", input.churchId);
  if (error) throw new Error(error.message);

  const { notifyUser } = await import("./social.server");
  await notifyUser({
    userId: row.user_id,
    actorId: userId,
    kind: "church_post",
    title: `${church.name} welcomed you`,
    body: "You are now part of this church on City Ministers.",
    link: `/church/${input.churchId}`,
  });
  return "done";
}
