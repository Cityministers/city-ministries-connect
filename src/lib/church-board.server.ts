import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { prayerActionFits, staffRole, type StaffRole } from "./api-schemas/app-church-board";

type Client = SupabaseClient<Database>;

export type Staffed = {
  church: { id: string; owner_id: string; name: string; lat: number | null; lng: number | null };
  role: StaffRole;
};

/**
 * The caller's part in running a church: the church itself or one of its moderators, else null.
 * Every board decision, on the website and in the phone app, starts here.
 */
export async function churchStaff(supabase: Client, userId: string, churchId: string): Promise<Staffed | null> {
  const { data: church } = await supabase
    .from("churches")
    .select("id, owner_id, name, lat, lng")
    .eq("id", churchId)
    .maybeSingle();
  if (!church) return null;
  const { data: member } =
    church.owner_id === userId
      ? { data: null }
      : await supabase
          .from("church_members")
          .select("role, status")
          .eq("church_id", churchId)
          .eq("user_id", userId)
          .maybeSingle();
  const role = staffRole(church.owner_id, userId, member);
  return role ? { church, role } : null;
}

/** The people waiting for a church's answer, oldest first. Read as the caller. */
export async function joinRequests(supabase: Client, churchId: string) {
  const { data, error } = await supabase
    .from("church_members")
    .select("id, user_id, created_at")
    .eq("church_id", churchId)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(200);
  if (error) throw error;
  const ids = data.map((row) => row.user_id);
  const { data: profiles } = ids.length
    ? await supabase.from("profiles").select("id, display_name").in("id", ids)
    : { data: [] };
  const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
  return data.map((row) => ({
    id: row.id,
    name: nameById.get(row.user_id)?.trim() || "A neighbor",
    askedAt: new Date(row.created_at).toISOString(),
  }));
}

/** The church or a moderator answers a request to list a post, or takes a listed post off the board. */
export async function decideBoardPost(
  supabase: Client,
  userId: string,
  input: { linkId: string; decision: "approve" | "decline" | "remove"; trust?: boolean | undefined },
): Promise<"done" | "not-staff" | "gone"> {
  const { data: link } = await supabase
    .from("church_posts")
    .select("id, church_id, requested_by, status")
    .eq("id", input.linkId)
    .maybeSingle();
  if (!link) return "gone";
  const staffed = await churchStaff(supabase, userId, link.church_id);
  if (!staffed) return "not-staff";

  const from = input.decision === "remove" ? "approved" : "pending";
  const { data: changed, error } = await supabase
    .from("church_posts")
    .update({ status: input.decision === "approve" ? "approved" : "declined" })
    .eq("id", link.id)
    .eq("status", from)
    .select("id");
  if (error) throw new Error(error.message);
  if (changed.length === 0) return "gone";

  if (input.decision === "approve" && input.trust) {
    // A moderator has no right of their own to add members, so this one row is written with
    // privileged access, after the check above, for the person whose request was just approved.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const added = await supabaseAdmin
      .from("church_members")
      .insert({ church_id: link.church_id, user_id: link.requested_by, added_by: userId, status: "approved" });
    if (added.error?.code === "23505") {
      await supabaseAdmin
        .from("church_members")
        .update({ status: "approved" })
        .eq("church_id", link.church_id)
        .eq("user_id", link.requested_by);
    } else if (added.error) throw new Error(added.error.message);
  }

  const name = staffed.church.name;
  const { notifyUser } = await import("./social.server");
  await notifyUser({
    userId: link.requested_by,
    actorId: userId,
    kind: "church_post",
    title:
      input.decision === "approve"
        ? `Your post is listed at ${name}`
        : input.decision === "decline"
          ? `${name} did not list your post`
          : `${name} took your post off its board`,
    body:
      input.decision === "approve"
        ? input.trust
          ? "Anything you post can be listed at their church right away."
          : "Visitors to their church page can see it now."
        : "You can still share it on the map.",
    link: `/church/${link.church_id}`,
  });
  return "done";
}

/** The church or a moderator answers a prayer waiting for the wall, or hides or removes a posted one. */
export async function moderatePrayer(
  supabase: Client,
  userId: string,
  input: { id: string; action: "approve" | "decline" | "hide" | "remove" },
): Promise<"done" | "not-staff" | "gone"> {
  const { data: prayer } = await supabase
    .from("prayers")
    .select("id, owner_id, church_id, short_title, lat, lng, status")
    .eq("id", input.id)
    .maybeSingle();
  if (!prayer?.church_id) return "gone";
  const staffed = await churchStaff(supabase, userId, prayer.church_id);
  if (!staffed) return "not-staff";
  if (!prayerActionFits(prayer.status, input.action)) return "gone";

  // Row-level security lets the church and its moderators change prayers on their own wall.
  const mine = () => supabase.from("prayers");
  const changed =
    input.action === "approve"
      ? await mine()
          .update({
            status: "active",
            // An approved prayer joins the map where its church is, unless its poster placed it.
            lat: prayer.lat ?? staffed.church.lat,
            lng: prayer.lng ?? staffed.church.lng,
          })
          .eq("id", prayer.id)
          .eq("status", "pending")
          .select("id")
      : input.action === "hide"
        ? await mine().update({ status: "hidden" }).eq("id", prayer.id).select("id")
        : await mine().delete().eq("id", prayer.id).select("id");
  if (changed.error) throw new Error(changed.error.message);
  if (changed.data.length === 0) return "gone";

  if (input.action === "approve") {
    const { notifyUser } = await import("./social.server");
    await notifyUser({
      userId: prayer.owner_id,
      actorId: userId,
      kind: "prayer_approved",
      title: "Your prayer is on the wall",
      body: `${staffed.church.name} approved "${prayer.short_title}".`,
      link: `/church/${staffed.church.id}`,
    });
  }
  return "done";
}
