import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { EventComment, NewEventComment } from "@/lib/api-schemas/app-events";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const GONE = "This event is no longer available.";

export const Route = createFileRoute("/api/public/app-event-comments")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listEventComments",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: z.object({ comments: z.array(EventComment) }),
        handler: async ({ input, supabase, userId }) => {
          const { openEvent } = await import("@/lib/events.server");
          const event = await openEvent(supabase, userId, input.id);
          if (!event) throw apiError(404, GONE);
          const { blockedBy } = await import("@/lib/blocks.server");
          const blocked = await blockedBy(supabase, userId);
          let query = supabase
            .from("event_comments")
            .select("id, author_id, body, created_at")
            .eq("event_id", event.id)
            .eq("status", "active");
          if (blocked.length > 0) query = query.not("author_id", "in", `(${blocked.join(",")})`);
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id")
            .limit(50);
          if (error) throw error;
          // Names are read as the caller: a visitor sees "A neighbor", as everywhere else.
          const authors = [...new Set(data.map((c) => c.author_id))];
          const { data: profiles } = authors.length
            ? await supabase.from("profiles").select("id, display_name").in("id", authors)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          const { personRefs } = await import("@/lib/people.server");
          const refs = await personRefs(supabase, authors);
          return {
            comments: data.map((c) => ({
              personId: refs.get(c.author_id) ?? null,
              id: c.id,
              author: nameById.get(c.author_id)?.trim() || "A neighbor",
              body: c.body,
              createdAt: new Date(c.created_at).toISOString(),
              mine: c.author_id === userId,
              canRemove: c.author_id === userId || event.ownerId === userId,
            })),
          };
        },
      }),
      apiPost({
        name: "addEventComment",
        input: NewEventComment,
        output: EventComment,
        handler: async ({ input, supabase, userId }) => {
          const { openEvent } = await import("@/lib/events.server");
          const event = await openEvent(supabase, userId, input.id);
          if (!event) throw apiError(404, GONE);
          const { blockedBetween } = await import("@/lib/blocks.server");
          if (await blockedBetween(userId, event.ownerId))
            throw apiError(403, "You can't comment on this event.");
          // Members cannot add this themselves: the block check above has to come first.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("event_comments")
            .insert({ event_id: event.id, author_id: userId, body: input.body })
            .select("id, body, created_at")
            .single();
          if (error) throw error;
          const { notifyUser, displayNameOf } = await import("@/lib/social.server");
          const author = await displayNameOf(userId);
          await notifyUser({
            userId: event.ownerId,
            actorId: userId,
            kind: "comment",
            title: `${author} commented on ${event.title}`,
            body: input.body.slice(0, 140),
            link: `/events/${event.id}`,
          });
          return {
            id: data.id,
            author,
            body: data.body,
            createdAt: new Date(data.created_at).toISOString(),
            mine: true,
            canRemove: true,
          };
        },
      }),
      apiDelete({
        name: "removeEventComment",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // Read as the caller: only a visible comment on an event they may see.
          const { data: comment, error } = await supabase
            .from("event_comments")
            .select("id, author_id, event_id, community_events!inner(owner_id)")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!comment) throw apiError(404, "That comment is already gone.");
          const host = comment.community_events.owner_id === userId;
          if (comment.author_id !== userId && !host)
            throw apiError(403, "Only its writer or the hosting church can remove a comment.");
          // The hosting church has no delete right of its own; its ownership was checked above.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error: gone } = await supabaseAdmin
            .from("event_comments")
            .delete()
            .eq("id", comment.id);
          if (gone) throw gone;
          return { ok: true };
        },
      }),
    ),
  },
});
