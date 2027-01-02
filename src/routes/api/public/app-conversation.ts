import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ANONYMOUS_GIVER } from "@/lib/api-schemas/app-agreements";
import { NewContact, NewPostContact, Thread } from "@/lib/api-schemas/app-people";
import { apiError, apiGet, apiHandlers, apiPatch, apiPost, apiPut } from "@/lib/api-route";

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

export const Route = createFileRoute("/api/public/app-conversation")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getConversation",
        input: z.object({ id: z.uuid() }),
        output: Thread,
        handler: async ({ input, supabase, userId }) => {
          const { data: convo, error } = await supabase
            .from("conversations")
            .select("id, post_type, post_id, free_item_id, event_id, shot_id")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          // Row-level security hides a conversation the member is not part of.
          if (!convo) throw apiError(404, "That conversation is no longer available.");

          const [rows, other] = await Promise.all([
            supabase
              .from("messages")
              .select("id, body, sender_id, created_at, media_kind, media_path")
              .eq("conversation_id", input.id)
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .limit(300),
            supabase
              .from("conversation_participants")
              .select("user_id")
              .eq("conversation_id", input.id)
              .neq("user_id", userId)
              .limit(1)
              .maybeSingle(),
          ]);
          if (rows.error) throw rows.error;
          const { data: profile } = other.data
            ? await supabase
                .from("profiles")
                .select("display_name")
                .eq("id", other.data.user_id)
                .maybeSingle()
            : { data: null };
          let subject = "";
          if (convo.post_id && convo.post_type && convo.post_type in TABLES) {
            const { data: post } = await supabase
              .from(TABLES[convo.post_type as keyof typeof TABLES])
              .select("short_title")
              .eq("id", convo.post_id)
              .maybeSingle();
            subject = post?.short_title ?? "";
          }
          const { dealIn, dealSubject } = await import("@/lib/agreements.server");
          const about = await dealSubject(supabase, userId, input.id);
          if (about?.subject) subject = about.subject;
          const { anonymousGivers } = await import("@/lib/conversations.server");
          const unnamed = other.data
            ? await anonymousGivers([convo], new Map([[convo.id, other.data.user_id]]))
            : new Set<string>();
          const { signMessageMedia } = await import("@/lib/message-media.server");
          const urls = await signMessageMedia(
            input.id,
            rows.data.map((r) => r.media_path).filter((p): p is string => Boolean(p)),
          );
          return {
            otherName: unnamed.has(convo.id)
              ? ANONYMOUS_GIVER
              : profile?.display_name?.trim() || "A neighbor",
            deal: await dealIn(supabase, userId, input.id),
            subject,
            messages: rows.data.reverse().map((r) => ({
              id: r.id,
              body: r.body,
              mine: r.sender_id === userId,
              createdAt: new Date(r.created_at).toISOString(),
              media:
                r.media_path && urls.has(r.media_path)
                  ? { video: r.media_kind === "video", url: urls.get(r.media_path) ?? "" }
                  : null,
            })),
          };
        },
      }),
      apiPatch({
        name: "markConversationRead",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("conversation_participants")
            .update({ last_read_at: new Date().toISOString() })
            .eq("conversation_id", input.id)
            .eq("user_id", userId);
          if (error) throw error;
          return { ok: true };
        },
      }),
      apiPost({
        name: "contactMinister",
        // The person is named by one of their ministry posts, and the conversation is about that post; or by a member reference.
        input: NewContact,
        output: z.object({ conversationId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { personOwner } = await import("@/lib/people.server");
          const ownerId = await personOwner(supabase, input.id);
          if (!ownerId) throw apiError(404, "This person isn't here anymore.");
          const { startConversationAbout, startConversationWith } =
            await import("@/lib/conversations.server");
          // Someone with no ministry posted is written to directly, about nothing in particular.
          const conversationId = await sending(() =>
            input.id.startsWith("u.")
              ? startConversationWith(userId, ownerId, input.body)
              : startConversationAbout(supabase, userId, "ministry", input.id, input.body),
          );
          return { conversationId };
        },
      }),
      apiPut({
        name: "contactPoster",
        summary: "A first message to the member behind a ministry, a need or a prayer posted with a name; blocks apply.",
        input: NewPostContact,
        output: z.object({ conversationId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { startConversationAbout } = await import("@/lib/conversations.server");
          const conversationId = await sending(() =>
            startConversationAbout(supabase, userId, input.kind, input.id, input.body),
          );
          return { conversationId };
        },
      }),
    ),
  },
});
