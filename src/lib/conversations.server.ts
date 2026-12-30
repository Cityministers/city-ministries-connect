import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import type { PostKind } from "./social.server";

/** A message that cannot be sent, with the status the phone app's operations answer with. */
export class ConversationError extends Error {
  constructor(
    readonly status: 400 | 403 | 404,
    message: string,
  ) {
    super(message);
    this.name = "ConversationError";
  }
}

async function sendMessageRow(conversationId: string, senderId: string, body: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: senderId, body });
  await supabaseAdmin
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversationId);
}

/**
 * Sample neighbours (demo profiles) answer back once, so visitors can see a
 * real two-way conversation while testing.
 */
async function maybeDemoReply(conversationId: string, otherUserId: string, toUserId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("display_name, is_demo")
    .eq("id", otherUserId)
    .maybeSingle();
  if (!profile?.is_demo) return;

  // Only auto-answer when they haven't spoken in this thread yet.
  const { data: already } = await supabaseAdmin
    .from("messages")
    .select("id")
    .eq("conversation_id", conversationId)
    .eq("sender_id", otherUserId)
    .limit(1);
  if ((already ?? []).length > 0) return;

  const name = profile.display_name || "A neighbor";
  const replies = [
    "Thanks so much for reaching out! I'd love to help. What day works best for you?",
    "Hi neighbor! Yes, I'm still available. Tell me a little more about what you need.",
    "So glad you messaged. I'm usually free evenings and Saturday mornings — does either work?",
    "Praise God, happy to connect! Let me know where you're at and we'll set something up.",
  ];
  const body = replies[Math.floor(Math.random() * replies.length)]!;
  await sendMessageRow(conversationId, otherUserId, body);

  const { notifyUser } = await import("./social.server");
  await notifyUser({
    userId: toUserId,
    actorId: otherUserId,
    kind: "message",
    title: `${name} replied to your message`,
    body,
    link: `/messages/${conversationId}`,
  });
}

/**
 * Starts (or reuses) a conversation with the member who posted something and sends the first
 * note. The one path for website and app, so the block rule cannot differ between them.
 */
export async function startConversationAbout(
  supabase: SupabaseClient<Database>,
  userId: string,
  postType: Extract<PostKind, "ministry" | "need" | "prayer">,
  postId: string,
  body: string,
): Promise<string> {
  const { getPostOwner, notifyUser, displayNameOf } = await import("./social.server");
  const owner = await getPostOwner(postType, postId);
  if (!owner) throw new ConversationError(404, "That post is no longer available.");
  if (postType === "need") {
    const { data: need } = await supabase
      .from("user_needs")
      .select("status")
      .eq("id", postId)
      .maybeSingle();
    if (need?.status !== "active")
      throw new ConversationError(400, "This need has already been met.");
  }
  if (owner.ownerId === userId) throw new ConversationError(400, "This is your own post.");
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, owner.ownerId))
    throw new ConversationError(403, "You can't message this member.");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Reuse an existing thread about this post between these two people.
  const { data: mine } = await supabaseAdmin
    .from("conversation_participants")
    .select("conversation_id")
    .eq("user_id", userId);
  const myIds = (mine ?? []).map((m) => m.conversation_id);
  let conversationId: string | null = null;
  if (myIds.length > 0) {
    const { data: shared } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", owner.ownerId)
      .in("conversation_id", myIds);
    const sharedIds = (shared ?? []).map((s) => s.conversation_id);
    if (sharedIds.length > 0) {
      const { data: existing } = await supabaseAdmin
        .from("conversations")
        .select("id")
        .in("id", sharedIds)
        .eq("post_type", postType)
        .eq("post_id", postId)
        .limit(1)
        .maybeSingle();
      conversationId = existing?.id ?? null;
    }
  }

  if (!conversationId) {
    const { data: convo, error } = await supabaseAdmin
      .from("conversations")
      .insert({ post_type: postType, post_id: postId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    conversationId = convo.id;
    await supabaseAdmin.from("conversation_participants").insert([
      { conversation_id: conversationId, user_id: userId },
      { conversation_id: conversationId, user_id: owner.ownerId },
    ]);
  }

  await sendMessageRow(conversationId, userId, body);
  await notifyUser({
    userId: owner.ownerId,
    actorId: userId,
    kind: "message",
    title: `${await displayNameOf(userId)} sent you a message`,
    body: body.slice(0, 140),
    link: `/messages/${conversationId}`,
  });
  await maybeDemoReply(conversationId, owner.ownerId, userId);
  return conversationId;
}

/** Adds a message to a conversation the member is part of. No message passes a block either way. */
export async function sendMessageIn(
  supabase: SupabaseClient<Database>,
  userId: string,
  conversationId: string,
  body: string,
): Promise<void> {
  const { data: mine } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!mine) throw new ConversationError(404, "That conversation is no longer available.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: others } = await supabaseAdmin
    .from("conversation_participants")
    .select("user_id")
    .eq("conversation_id", conversationId)
    .neq("user_id", userId);
  const { blockedBetween } = await import("./blocks.server");
  for (const person of others ?? []) {
    if (await blockedBetween(userId, person.user_id))
      throw new ConversationError(403, "You can't message this member.");
  }

  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: userId,
    body,
  });
  if (error) throw new Error(error.message);

  await supabase
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversationId);

  const other = others?.[0];
  if (other) {
    const { notifyUser, displayNameOf } = await import("./social.server");
    await notifyUser({
      userId: other.user_id,
      actorId: userId,
      kind: "message",
      title: `${await displayNameOf(userId)} sent you a message`,
      body: body.slice(0, 140),
      link: `/messages/${conversationId}`,
    });
    await maybeDemoReply(conversationId, other.user_id, userId);
  }
}
