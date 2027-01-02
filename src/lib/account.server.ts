import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/**
 * Deletes a member's content and then the account itself. `supabase` acts as that member; `uid` must come
 * from their verified session, never from a request.
 */
export async function deleteAccount(supabase: SupabaseClient<Database>, uid: string): Promise<void> {
  // Remove the user's content rows first (owner-scoped via RLS).
  await supabase.from("user_ministries").delete().eq("owner_id", uid);
  await supabase.from("user_needs").delete().eq("owner_id", uid);
  await supabase.from("prayers").delete().eq("owner_id", uid);
  await supabase.from("shape_suggestions").delete().eq("owner_id", uid);
  await supabase.from("favorites").delete().eq("user_id", uid);
  await supabase.from("post_reactions").delete().eq("user_id", uid);
  await supabase.from("post_comments").delete().eq("user_id", uid);
  await supabase.from("notifications").delete().eq("user_id", uid);
  // Photos and videos sent in messages go first, while the messages still say where they are.
  const { removeMessageMediaOf } = await import("@/lib/message-media.server");
  await removeMessageMediaOf(uid);
  await supabase.from("messages").delete().eq("sender_id", uid);
  await supabase.from("conversation_participants").delete().eq("user_id", uid);
  await supabase.from("shape_profiles").delete().eq("owner_id", uid);
  await supabase.from("profiles").delete().eq("id", uid);

  // Best-effort cleanup of uploaded photos.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: files } = await supabaseAdmin.storage.from("ministry-avatars").list(uid, { limit: 200 });
  if (files && files.length > 0) {
    await supabaseAdmin.storage.from("ministry-avatars").remove(files.map((f) => `${uid}/${f.name}`));
  }

  const { removeFreePhotosOf } = await import("@/lib/free-items.server");
  await removeFreePhotosOf(uid);
  const { removeEventMediaOf } = await import("@/lib/events.server");
  await removeEventMediaOf(uid);
  const { removeContactPhotosOf } = await import("@/lib/contacts.server");
  await removeContactPhotosOf(uid);

  // Shots, follows and ministry alerts carry no link to the account, so nothing removes them with it:
  // they go here, scoped to this member, with the video files in the member's own folder.
  await supabaseAdmin.from("neighborhood_videos").delete().eq("owner_id", uid);
  const { data: videos } = await supabaseAdmin.storage.from("neighborhood-videos").list(uid, { limit: 1000 });
  if (videos && videos.length > 0) {
    await supabaseAdmin.storage.from("neighborhood-videos").remove(videos.map((f) => `${uid}/${f.name}`));
  }
  await supabaseAdmin.from("follows").delete().eq("user_id", uid);
  await supabaseAdmin.from("ministry_type_follows").delete().eq("user_id", uid);

  const { error } = await supabaseAdmin.auth.admin.deleteUser(uid);
  if (error) throw new Error(error.message);
}
