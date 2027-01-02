import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ANONYMOUS_GIVER } from "@/lib/api-schemas/app-agreements";
import { FreeComment, NewFreeComment } from "@/lib/api-schemas/app-free";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const GONE = "This item is no longer listed.";

export const Route = createFileRoute("/api/public/app-free-comments")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFreeComments",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: z.object({ comments: z.array(FreeComment) }),
        handler: async ({ input, supabase, userId }) => {
          const { openFreeItem } = await import("@/lib/free-items.server");
          const item = await openFreeItem(supabase, userId, input.id);
          if (!item) throw apiError(404, GONE);
          const { blockedBy } = await import("@/lib/blocks.server");
          const blocked = await blockedBy(supabase, userId);
          let query = supabase
            .from("free_item_comments")
            .select("id, author_id, body, created_at")
            .eq("item_id", item.id)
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
              personId: item.anonymous && c.author_id === item.ownerId ? null : (refs.get(c.author_id) ?? null),
              id: c.id,
              author:
                item.anonymous && c.author_id === item.ownerId
                  ? ANONYMOUS_GIVER
                  : nameById.get(c.author_id)?.trim() || "A neighbor",
              body: c.body,
              createdAt: new Date(c.created_at).toISOString(),
              mine: c.author_id === userId,
              canRemove: c.author_id === userId || item.ownerId === userId,
            })),
          };
        },
      }),
      apiPost({
        name: "addFreeComment",
        input: NewFreeComment,
        output: FreeComment,
        handler: async ({ input, supabase, userId }) => {
          const { openFreeItem } = await import("@/lib/free-items.server");
          const item = await openFreeItem(supabase, userId, input.id);
          if (!item) throw apiError(404, GONE);
          const { blockedBetween } = await import("@/lib/blocks.server");
          if (await blockedBetween(userId, item.ownerId))
            throw apiError(403, "You can't comment on this item.");
          // Members cannot add this themselves: the block check above has to come first.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("free_item_comments")
            .insert({ item_id: item.id, author_id: userId, body: input.body })
            .select("id, body, created_at")
            .single();
          if (error) throw error;
          const { notifyUser, displayNameOf } = await import("@/lib/social.server");
          const author =
            item.anonymous && item.ownerId === userId ? ANONYMOUS_GIVER : await displayNameOf(userId);
          if (item.ownerId !== userId)
            await notifyUser({
              userId: item.ownerId,
              actorId: userId,
              kind: "comment",
              title: `${author} commented on ${item.title}`,
              body: input.body.slice(0, 140),
              link: `/free-item/${item.id}`,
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
        name: "removeFreeComment",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // Read as the caller: only a visible comment on an item they may see.
          const { data: comment, error } = await supabase
            .from("free_item_comments")
            .select("id, author_id, church_free_items!inner(owner_id)")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!comment) throw apiError(404, "That comment is already gone.");
          const giver = comment.church_free_items.owner_id === userId;
          if (comment.author_id !== userId && !giver)
            throw apiError(403, "Only its writer or the item's giver can remove a comment.");
          // The giver has no delete right of their own; their ownership was checked above.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error: gone } = await supabaseAdmin
            .from("free_item_comments")
            .delete()
            .eq("id", comment.id);
          if (gone) throw gone;
          return { ok: true };
        },
      }),
    ),
  },
});
