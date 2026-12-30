import { FRIENDS_LINK } from "./people.server";

/**
 * Accepts a friend request. Members cannot change a request themselves, so this is the only way
 * one becomes a friendship: it changes only a pending request addressed to `recipientId`.
 * False when there is no such request.
 */
export async function acceptFriendRequest(
  recipientId: string,
  requestId: string,
): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("friend_requests")
    .update({ status: "accepted", updated_at: new Date().toISOString() })
    .eq("id", requestId)
    .eq("recipient_id", recipientId)
    .eq("status", "pending")
    .select("requester_id")
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  const { notifyUser, displayNameOf } = await import("./social.server");
  await notifyUser({
    userId: data.requester_id,
    actorId: recipientId,
    kind: "friend",
    title: `${await displayNameOf(recipientId)} accepted your friend request`,
    link: FRIENDS_LINK,
  });
  return true;
}
