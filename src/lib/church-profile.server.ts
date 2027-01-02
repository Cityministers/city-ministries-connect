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

/** The church, or one of its moderators, says yes or no to someone who asked to join. */
export async function decideJoinRequest(
  supabase: Client,
  userId: string,
  input: { churchId: string; requestId: string; approve: boolean },
): Promise<"done" | "not-owner" | "gone"> {
  const { churchStaff } = await import("./church-board.server");
  const staffed = await churchStaff(supabase, userId, input.churchId);
  if (!staffed) return "not-owner";
  const church = staffed.church;

  const { data: row } = await supabase
    .from("church_members")
    .select("id, user_id")
    .eq("id", input.requestId)
    .eq("church_id", input.churchId)
    .eq("status", "pending")
    .maybeSingle();
  if (!row) return "gone";

  // A moderator has no right of their own to change member rows (that would let one choose
  // moderators), so their answer is written with privileged access: after the check above, and
  // only for this one request while it is still waiting.
  const writer =
    staffed.role === "owner"
      ? supabase
      : (await import("@/integrations/supabase/client.server")).supabaseAdmin;

  if (!input.approve) {
    const { error } = await writer
      .from("church_members")
      .delete()
      .eq("id", input.requestId)
      .eq("church_id", input.churchId)
      .eq("status", "pending");
    if (error) throw new Error(error.message);
    return "done";
  }

  const { error } = await writer
    .from("church_members")
    .update({ status: "approved", role: "member" })
    .eq("id", input.requestId)
    .eq("church_id", input.churchId)
    .eq("status", "pending");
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
