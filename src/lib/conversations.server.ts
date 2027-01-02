import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import type { MessageMedia } from "./message-media.server";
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
  const { getPostOwner } = await import("./social.server");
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
  if (postType === "prayer") {
    // A conversation names both people, so a prayer posted without a name cannot be messaged.
    const { data: prayer } = await supabase
      .from("prayers")
      .select("anonymous, status")
      .eq("id", postId)
      .maybeSingle();
    if (prayer?.status !== "active")
      throw new ConversationError(404, "That post is no longer available.");
    if (prayer.anonymous)
      throw new ConversationError(400, "This prayer was posted without a name, so it can't be messaged.");
  }
  if (owner.ownerId === userId) throw new ConversationError(400, "This is your own post.");
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, owner.ownerId))
    throw new ConversationError(403, "You can't message this member.");

  return openThread(userId, owner.ownerId, { post_type: postType, post_id: postId }, body);
}

/**
 * Starts (or reuses) a conversation with the church hosting an event and sends the first note.
 * `openEvent` has already read the event as the caller, so it is one they may see.
 */
export async function startConversationWithHost(
  supabase: SupabaseClient<Database>,
  userId: string,
  eventId: string,
  body: string,
): Promise<string> {
  const { openEvent } = await import("./events.server");
  const event = await openEvent(supabase, userId, eventId);
  if (!event) throw new ConversationError(404, "That event is no longer available.");
  if (event.ownerId === userId) throw new ConversationError(400, "This is your own event.");
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, event.ownerId))
    throw new ConversationError(403, "You can't message this member.");
  return openThread(userId, event.ownerId, { event_id: eventId }, body);
}

/**
 * Starts (or reuses) a conversation with the member giving a free item away and sends the first
 * note. `openFreeItem` reads the item as the caller, so it is one they may see.
 */
export async function startConversationWithGiver(
  supabase: SupabaseClient<Database>,
  userId: string,
  itemId: string,
  body: string,
): Promise<string> {
  const { openFreeItem } = await import("./free-items.server");
  const item = await openFreeItem(supabase, userId, itemId);
  if (!item) throw new ConversationError(404, "That item is no longer listed.");
  if (item.ownerId === userId) throw new ConversationError(400, "This is your own item.");
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, item.ownerId))
    throw new ConversationError(403, "You can't message this member.");
  return openThread(userId, item.ownerId, { free_item_id: itemId }, body);
}

/**
 * Starts (or reuses) a conversation with the member who posted a shot and sends the first note.
 * `openShot` reads the shot as the caller, so it is one they may see.
 */
export async function startConversationWithShotPoster(
  supabase: SupabaseClient<Database>,
  userId: string,
  shotId: string,
  body: string,
): Promise<string> {
  const { openShot } = await import("./shots.server");
  const shot = await openShot(supabase, userId, shotId);
  if (!shot) throw new ConversationError(404, "That video is no longer here.");
  if (shot.ownerId === userId) throw new ConversationError(400, "This is your own video.");
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, shot.ownerId))
    throw new ConversationError(403, "You can't message this member.");
  return openThread(userId, shot.ownerId, { shot_id: shotId }, body);
}

/**
 * Starts (or reuses) a conversation with a member about nothing in particular: someone with no
 * ministry posted, reached from their page. `ownerId` is a member the caller may see.
 */
export async function startConversationWith(
  userId: string,
  ownerId: string,
  body: string,
): Promise<string> {
  if (ownerId === userId) throw new ConversationError(400, "This is your own page.");
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, ownerId))
    throw new ConversationError(403, "You can't message this member.");
  return openThread(userId, ownerId, { direct: true }, body);
}

export const AVAILABLE_QUESTION = "Still available?";
/** What the one-tap question said before; either one counts as already asked. */
const ASKED = [AVAILABLE_QUESTION, "Are you available?"];

/**
 * Sends the one-tap "Still available?" about a ministry or a need. It goes through the same
 * path as every first message, so blocks apply; asking twice in a row sends nothing new.
 */
export async function askIfAvailable(
  supabase: SupabaseClient<Database>,
  userId: string,
  postType: "ministry" | "need",
  postId: string,
): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: threads } = await supabase
    .from("conversations")
    .select("id")
    .eq("post_type", postType)
    .eq("post_id", postId);
  const ids = (threads ?? []).map((t) => t.id);
  if (ids.length > 0) {
    const { data: last } = await supabaseAdmin
      .from("messages")
      .select("conversation_id, sender_id, body")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last && last.sender_id === userId && ASKED.includes(last.body))
      throw new ConversationError(400, "You already asked. Find the answer under Messages.");
  }
  return startConversationAbout(supabase, userId, postType, postId, AVAILABLE_QUESTION);
}

/** The name a message is sent under: nothing that names the giver of an anonymous free item. */
async function senderName(conversationId: string, senderId: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: convo } = await supabaseAdmin
    .from("conversations")
    .select("free_item_id")
    .eq("id", conversationId)
    .maybeSingle();
  if (convo?.free_item_id) {
    const { data: item } = await supabaseAdmin
      .from("church_free_items")
      .select("owner_id, anonymous")
      .eq("id", convo.free_item_id)
      .maybeSingle();
    if (item?.anonymous && item.owner_id === senderId) {
      const { ANONYMOUS_GIVER } = await import("./api-schemas/app-agreements");
      return ANONYMOUS_GIVER;
    }
  }
  const { displayNameOf } = await import("./social.server");
  return displayNameOf(senderId);
}

/**
 * For the caller's conversations about free items given anonymously, the ones where the other
 * person is that giver: their name is never sent.
 */
export async function anonymousGivers(
  convos: { id: string; free_item_id: string | null }[],
  otherByConvo: Map<string, string>,
): Promise<Set<string>> {
  const hidden = new Set<string>();
  const itemIds = [...new Set(convos.map((c) => c.free_item_id).filter((id): id is string => Boolean(id)))];
  if (itemIds.length === 0) return hidden;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: items } = await supabaseAdmin
    .from("church_free_items")
    .select("id, owner_id")
    .in("id", itemIds)
    .eq("anonymous", true);
  const ownerByItem = new Map((items ?? []).map((i) => [i.id, i.owner_id]));
  for (const c of convos) {
    if (c.free_item_id && ownerByItem.get(c.free_item_id) === otherByConvo.get(c.id)) hidden.add(c.id);
  }
  return hidden;
}

type Subject =
  | { post_type: PostKind; post_id: string }
  | { event_id: string }
  | { free_item_id: string }
  | { shot_id: string }
  | { direct: true };

/** The thread between two members about one thing, with a new note in it. Callers check blocks first. */
async function openThread(
  userId: string,
  ownerId: string,
  subject: Subject,
  body: string,
): Promise<string> {
  const { notifyUser, displayNameOf } = await import("./social.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Reuse an existing thread about this between these two people.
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
      .eq("user_id", ownerId)
      .in("conversation_id", myIds);
    const sharedIds = (shared ?? []).map((s) => s.conversation_id);
    if (sharedIds.length > 0) {
      const about = supabaseAdmin.from("conversations").select("id").in("id", sharedIds);
      const { data: existing } = await (
        "direct" in subject
          ? about.is("post_id", null).is("event_id", null).is("free_item_id", null).is("shot_id", null)
          : "event_id" in subject
          ? about.eq("event_id", subject.event_id)
          : "free_item_id" in subject
            ? about.eq("free_item_id", subject.free_item_id)
            : "shot_id" in subject
              ? about.eq("shot_id", subject.shot_id)
              : about.eq("post_type", subject.post_type).eq("post_id", subject.post_id)
      )
        .limit(1)
        .maybeSingle();
      conversationId = existing?.id ?? null;
    }
  }

  if (!conversationId) {
    const { data: convo, error } = await supabaseAdmin
      .from("conversations")
      .insert(
        "direct" in subject
          ? {}
          : "event_id" in subject
          ? { event_id: subject.event_id }
          : "free_item_id" in subject
            ? { free_item_id: subject.free_item_id }
            : "shot_id" in subject
              ? { shot_id: subject.shot_id }
              : { post_type: subject.post_type, post_id: subject.post_id },
      )
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    conversationId = convo.id;
    await supabaseAdmin.from("conversation_participants").insert([
      { conversation_id: conversationId, user_id: userId },
      { conversation_id: conversationId, user_id: ownerId },
    ]);
  }

  await sendMessageRow(conversationId, userId, body);
  await notifyUser({
    userId: ownerId,
    actorId: userId,
    kind: "message",
    title: `${await displayNameOf(userId)} sent you a message`,
    body: body.slice(0, 140),
    link: `/messages/${conversationId}`,
  });
  await maybeDemoReply(conversationId, ownerId, userId);
  return conversationId;
}

/** The other people in a conversation the member may write in; refuses a stranger or a block either way. */
export async function mayWriteIn(
  supabase: SupabaseClient<Database>,
  userId: string,
  conversationId: string,
): Promise<{ user_id: string }[]> {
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
  return others ?? [];
}

/** Adds a message to a conversation the member is part of. No message passes a block either way. */
export async function sendMessageIn(
  supabase: SupabaseClient<Database>,
  userId: string,
  conversationId: string,
  body: string,
  /** Stores the photo or video; run only once the member may write here. */
  attach?: () => Promise<MessageMedia>,
): Promise<void> {
  const others = await mayWriteIn(supabase, userId, conversationId);

  const media = attach ? await attach() : null;
  const { replyWords } = await import("./api-schemas/app-people");
  body = replyWords(body, media?.kind ?? null);
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: userId,
    body,
    ...(media ? { media_kind: media.kind, media_path: media.path } : {}),
  });
  if (error) {
    if (media) {
      const { dropMessageMedia } = await import("./message-media.server");
      await dropMessageMedia(media.path);
    }
    throw new Error(error.message);
  }

  await supabase
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversationId);

  const other = others[0];
  if (other) {
    const { notifyUser } = await import("./social.server");
    await notifyUser({
      userId: other.user_id,
      actorId: userId,
      kind: "message",
      title: `${await senderName(conversationId, userId)} sent you a message`,
      body: body.slice(0, 140),
      link: `/messages/${conversationId}`,
    });
    await maybeDemoReply(conversationId, other.user_id, userId);
  }
}
