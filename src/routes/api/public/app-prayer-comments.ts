import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { commentAuthor, NewPrayerComment, PrayerComment } from "@/lib/api-schemas/app-prayers";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const GONE = "This prayer is no longer listed.";

export const Route = createFileRoute("/api/public/app-prayer-comments")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPrayerComments",
        summary: "The kind words under a prayer, newest first; the same comments the website shows.",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: z.object({ comments: z.array(PrayerComment) }),
        handler: async ({ input, supabase, userId }) => {
          const { openPrayer } = await import("@/lib/prayer-responses.server");
          const prayer = await openPrayer(supabase, userId, input.id);
          if (!prayer) throw apiError(404, GONE);
          const { blockedBy } = await import("@/lib/blocks.server");
          const blocked = await blockedBy(supabase, userId);
          // Members can read only their own comments; the prayer was read as the caller above.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          let query = supabaseAdmin
            .from("post_comments")
            .select("id, user_id, body, created_at")
            .eq("post_type", "prayer")
            .eq("post_id", prayer.id);
          if (blocked.length > 0) query = query.not("user_id", "in", `(${blocked.join(",")})`);
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id")
            .limit(50);
          if (error) throw error;
          // Names are read as the caller: a visitor sees "A neighbor", as everywhere else.
          const authors = [...new Set(data.map((c) => c.user_id))];
          const { data: profiles } = authors.length
            ? await supabase.from("profiles").select("id, display_name").in("id", authors)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          const { personRefs } = await import("@/lib/people.server");
          const refs = await personRefs(supabase, authors);
          return {
            comments: data.map((c) => ({
              id: c.id,
              author: commentAuthor(prayer, c.user_id, nameById.get(c.user_id)),
              personId: prayer.anonymous && c.user_id === prayer.ownerId ? null : (refs.get(c.user_id) ?? null),
              body: c.body,
              createdAt: new Date(c.created_at).toISOString(),
              mine: c.user_id === userId,
              canRemove: c.user_id === userId || prayer.ownerId === userId,
            })),
          };
        },
      }),
      apiPost({
        name: "addPrayerComment",
        input: NewPrayerComment,
        output: PrayerComment,
        handler: async ({ input, supabase, userId }) => {
          const { openPrayer } = await import("@/lib/prayer-responses.server");
          const prayer = await openPrayer(supabase, userId, input.id);
          if (!prayer) throw apiError(404, GONE);
          const { blockedBetween } = await import("@/lib/blocks.server");
          if (await blockedBetween(userId, prayer.ownerId))
            throw apiError(403, "You can't comment on this prayer.");
          const { data, error } = await supabase
            .from("post_comments")
            .insert({ user_id: userId, post_type: "prayer", post_id: prayer.id, body: input.body })
            .select("id, body, created_at")
            .single();
          if (error) throw error;
          const { notifyUser, displayNameOf } = await import("@/lib/social.server");
          const author = commentAuthor(prayer, userId, await displayNameOf(userId));
          if (prayer.ownerId !== userId)
            await notifyUser({
              userId: prayer.ownerId,
              actorId: userId,
              kind: "comment",
              title: `${author} commented on "${prayer.title}"`,
              body: input.body.slice(0, 140),
              link: "/profile?tab=posts",
            });
          return {
            id: data.id,
            author,
            personId: null,
            body: data.body,
            createdAt: new Date(data.created_at).toISOString(),
            mine: true,
            canRemove: true,
          };
        },
      }),
      apiDelete({
        name: "removePrayerComment",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: comment, error } = await supabaseAdmin
            .from("post_comments")
            .select("id, user_id, post_id")
            .eq("id", input.id)
            .eq("post_type", "prayer")
            .maybeSingle();
          if (error) throw error;
          if (!comment) throw apiError(404, "That comment is already gone.");
          if (comment.user_id !== userId) {
            // Whoever posted the prayer may clear a comment under it; read as the caller.
            const { data: prayer } = await supabase
              .from("prayers")
              .select("owner_id")
              .eq("id", comment.post_id)
              .maybeSingle();
            if (prayer?.owner_id !== userId)
              throw apiError(403, "Only its writer or the prayer's poster can remove a comment.");
          }
          const { error: gone } = await supabaseAdmin.from("post_comments").delete().eq("id", comment.id);
          if (gone) throw gone;
          return { ok: true };
        },
      }),
    ),
  },
});
