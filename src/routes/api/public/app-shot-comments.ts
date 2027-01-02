import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ShotComment, NewShotComment } from "@/lib/api-schemas/app-shots";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const GONE = "This video is no longer here.";

export const Route = createFileRoute("/api/public/app-shot-comments")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listShotComments",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: z.object({ comments: z.array(ShotComment) }),
        handler: async ({ input, supabase, userId }) => {
          const { openShot } = await import("@/lib/shots.server");
          const shot = await openShot(supabase, userId, input.id);
          if (!shot) throw apiError(404, GONE);
          const { blockedBy } = await import("@/lib/blocks.server");
          const blocked = await blockedBy(supabase, userId);
          let query = supabase
            .from("shot_comments")
            .select("id, author_id, body, created_at")
            .eq("video_id", shot.id)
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
              canRemove: c.author_id === userId || shot.ownerId === userId,
            })),
          };
        },
      }),
      apiPost({
        name: "addShotComment",
        input: NewShotComment,
        output: ShotComment,
        handler: async ({ input, supabase, userId }) => {
          const { openShot } = await import("@/lib/shots.server");
          const shot = await openShot(supabase, userId, input.id);
          if (!shot) throw apiError(404, GONE);
          const { blockedBetween } = await import("@/lib/blocks.server");
          if (await blockedBetween(userId, shot.ownerId))
            throw apiError(403, "You can't comment on this video.");
          // Members cannot add this themselves: the block check above has to come first.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("shot_comments")
            .insert({ video_id: shot.id, author_id: userId, body: input.body })
            .select("id, body, created_at")
            .single();
          if (error) throw error;
          const { notifyUser, displayNameOf } = await import("@/lib/social.server");
          const author = await displayNameOf(userId);
          if (shot.ownerId !== userId)
            await notifyUser({
              userId: shot.ownerId,
              actorId: userId,
              kind: "comment",
              title: `${author} commented on ${shot.title}`,
              body: input.body.slice(0, 140),
              link: `/shots/${shot.id}`,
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
        name: "removeShotComment",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // Read as the caller: only a visible comment on a video they may see.
          const { data: comment, error } = await supabase
            .from("shot_comments")
            .select("id, author_id, neighborhood_videos!inner(owner_id)")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!comment) throw apiError(404, "That comment is already gone.");
          const poster = comment.neighborhood_videos.owner_id === userId;
          if (comment.author_id !== userId && !poster)
            throw apiError(403, "Only its writer or the video's poster can remove a comment.");
          // The poster has no delete right of their own; their ownership was checked above.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error: gone } = await supabaseAdmin
            .from("shot_comments")
            .delete()
            .eq("id", comment.id);
          if (gone) throw gone;
          return { ok: true };
        },
      }),
    ),
  },
});
