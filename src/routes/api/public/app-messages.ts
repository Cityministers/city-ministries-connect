import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import {
  ConversationList,
  isUnread,
  NewMessageVideo,
  NewReply,
  replyProblem,
} from "@/lib/api-schemas/app-people";
import { VIDEO_TYPES, VideoUpload } from "@/lib/api-schemas/app-events";
import { ANONYMOUS_GIVER } from "@/lib/api-schemas/app-agreements";
import { apiError, apiGet, apiHandlers, apiPost, apiPut } from "@/lib/api-route";

/** Turns a refused message into the answer the phone shows. */
async function sending<T>(work: () => Promise<T>): Promise<T> {
  const { ConversationError } = await import("@/lib/conversations.server");
  try {
    return await work();
  } catch (error) {
    if (error instanceof ConversationError) throw apiError(error.status, error.message);
    throw error;
  }
}

const TABLES = { ministry: "user_ministries", need: "user_needs", prayer: "prayers" } as const;

export const Route = createFileRoute("/api/public/app-messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversations",
        output: ConversationList,
        handler: async ({ supabase, userId }) => {
          const { data: mine, error } = await supabase
            .from("conversation_participants")
            .select("conversation_id, last_read_at")
            .eq("user_id", userId);
          if (error) throw error;
          if (mine.length === 0) return { conversations: [] };
          const ids = mine.map((m) => m.conversation_id);

          // Read as the member: the database returns only their own conversations and messages.
          const [convos, others, msgs] = await Promise.all([
            supabase
              .from("conversations")
              .select("id, post_type, post_id, event_id, free_item_id, shot_id, last_message_at")
              .in("id", ids)
              .order("last_message_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(100),
            supabase
              .from("conversation_participants")
              .select("conversation_id, user_id")
              .in("conversation_id", ids)
              .neq("user_id", userId),
            supabase
              .from("messages")
              .select("conversation_id, body, sender_id, created_at")
              .in("conversation_id", ids)
              .order("created_at", { ascending: false })
              .limit(500),
          ]);
          if (convos.error) throw convos.error;
          if (others.error) throw others.error;
          if (msgs.error) throw msgs.error;

          const otherByConvo = new Map(others.data.map((o) => [o.conversation_id, o.user_id]));
          const otherIds = [...new Set(others.data.map((o) => o.user_id))];
          const { data: profiles } = otherIds.length
            ? await supabase.from("profiles").select("id, display_name").in("id", otherIds)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

          const titleByPost = new Map<string, string>();
          for (const kind of ["ministry", "need", "prayer"] as const) {
            const postIds = convos.data
              .filter((c) => c.post_type === kind && c.post_id)
              .map((c) => c.post_id!);
            if (postIds.length === 0) continue;
            const { data: posts } = await supabase
              .from(TABLES[kind])
              .select("id, short_title")
              .in("id", postIds);
            for (const post of posts ?? []) titleByPost.set(post.id, post.short_title);
          }

          const eventIds = convos.data.filter((c) => c.event_id).map((c) => c.event_id!);
          if (eventIds.length > 0) {
            const { data: events } = await supabase
              .from("community_events")
              .select("id, title")
              .in("id", eventIds);
            for (const event of events ?? []) titleByPost.set(event.id, event.title);
          }

          const freeIds = convos.data.filter((c) => c.free_item_id).map((c) => c.free_item_id!);
          if (freeIds.length > 0) {
            const { data: items } = await supabase
              .from("church_free_items")
              .select("id, title")
              .in("id", freeIds);
            for (const item of items ?? []) titleByPost.set(item.id, item.title);
          }

          const shotIds = convos.data.filter((c) => c.shot_id).map((c) => c.shot_id!);
          if (shotIds.length > 0) {
            const { data: shots } = await supabase
              .from("neighborhood_videos")
              .select("id, title")
              .in("id", shotIds);
            for (const shot of shots ?? []) titleByPost.set(shot.id, shot.title);
          }

          const { blockedBy } = await import("@/lib/blocks.server");
          const blocked = new Set(await blockedBy(supabase, userId));
          const { anonymousGivers } = await import("@/lib/conversations.server");
          const unnamed = await anonymousGivers(convos.data, otherByConvo);

          return {
            conversations: convos.data
              // A conversation with someone the member blocked stays out of their list.
              .filter((c) => !blocked.has(otherByConvo.get(c.id) ?? ""))
              .map((c) => {
                const last = msgs.data.find((m) => m.conversation_id === c.id);
                // Unread means the other person wrote since the member last looked, even if the member wrote after.
                const theirs = msgs.data.find(
                  (m) => m.conversation_id === c.id && m.sender_id !== userId,
                );
                const lastRead = mine.find((m) => m.conversation_id === c.id)?.last_read_at;
                return {
                  id: c.id,
                  otherName: unnamed.has(c.id)
                    ? ANONYMOUS_GIVER
                    : nameById.get(otherByConvo.get(c.id) ?? "")?.trim() || "A neighbor",
                  subject: titleByPost.get(c.event_id ?? c.free_item_id ?? c.shot_id ?? c.post_id ?? "") ?? "",
                  lastMessage: last?.body ?? "",
                  lastMessageAt: new Date(c.last_message_at).toISOString(),
                  unread: isUnread(theirs, userId, lastRead),
                };
              }),
          };
        },
      }),
      apiPost({
        name: "sendMessage",
        summary: "A message in a conversation the caller is part of: words, one photo, or one video already uploaded.",
        input: NewReply,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const problem = replyProblem(input);
          if (problem) throw apiError(400, problem);
          const { sendMessageIn } = await import("@/lib/conversations.server");
          const { photo, video } = input;
          const attach = photo
            ? async () => {
                const { storeMessagePhoto } = await import("@/lib/message-media.server");
                return storeMessagePhoto(input.conversationId, photo);
              }
            : video
              ? async () => {
                  const { acceptMessageVideo } = await import("@/lib/message-media.server");
                  return acceptMessageVideo(input.conversationId, video.uploadId, video.frames);
                }
              : undefined;
          await sending(() => sendMessageIn(supabase, userId, input.conversationId, input.body, attach));
          return { ok: true };
        },
      }),
      // A video is too large to pass through this server, so the phone sends it straight to storage.
      apiPut({
        name: "startMessageVideo",
        input: NewMessageVideo,
        output: VideoUpload,
        handler: async ({ input, supabase, userId }) => {
          const { mayWriteIn } = await import("@/lib/conversations.server");
          await sending(() => mayWriteIn(supabase, userId, input.conversationId));
          const { startMessageVideo } = await import("@/lib/message-media.server");
          return startMessageVideo(input.conversationId, VIDEO_TYPES[input.type]);
        },
      }),
    ),
  },
});
