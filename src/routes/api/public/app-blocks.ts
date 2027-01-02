import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { BlockedList, BlockRef, blockedName } from "@/lib/api-schemas/app-blocks";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-blocks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBlockedMembers",
        output: BlockedList,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("member_blocks")
            .select("id, blocked_id, hidden_name, created_at")
            .eq("blocker_id", userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(500);
          if (error) throw error;
          const named = data.filter((row) => !row.hidden_name).map((row) => row.blocked_id);
          const { data: profiles } = named.length
            ? await supabase.from("profiles").select("id, display_name").in("id", named)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          return {
            members: data.map((row) => ({
              id: row.id,
              name: blockedName(row.hidden_name, nameById.get(row.blocked_id)),
              blockedAt: new Date(row.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "blockMember",
        // The member is named by one of their posts, so the phone never handles another member's id.
        input: BlockRef,
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const found =
            input.kind === "need"
              ? await supabase
                  .from("user_needs")
                  .select("owner_id")
                  .eq("id", input.id)
                  .eq("status", "active")
                  .maybeSingle()
              : input.kind === "ministry"
                ? await supabase
                    .from("user_ministries")
                    .select("owner_id")
                    .eq("id", input.id)
                    .eq("status", "active")
                    .maybeSingle()
                : input.kind === "free"
                  ? await supabase
                      .from("church_free_items")
                      .select("owner_id, anonymous")
                      .eq("id", input.id)
                      .eq("status", "active")
                      .maybeSingle()
                  : input.kind === "shot"
                    ? await supabase
                        .from("neighborhood_videos")
                        .select("owner_id")
                        .eq("id", input.id)
                        .eq("status", "approved")
                        .maybeSingle()
                    : await supabase
                      .from("prayers")
                      .select("owner_id, anonymous")
                      .eq("id", input.id)
                      .eq("status", "active")
                      .maybeSingle();
          if (!found.data) throw apiError(404, "This post is no longer available.");
          const blockedId = found.data.owner_id;
          if (blockedId === userId) throw apiError(400, "This is your own post.");
          const hiddenName = "anonymous" in found.data ? Boolean(found.data.anonymous) : false;

          const { data: row, error } = await supabase
            .from("member_blocks")
            .insert({ blocker_id: userId, blocked_id: blockedId, hidden_name: hiddenName })
            .select("id")
            .single();
          if (!error) {
            // A block ends any friendship, request, follow or Amen between the two.
            const { severTies } = await import("@/lib/people.server");
            await severTies(userId, blockedId);
            return { id: row.id };
          }
          // Already blocked: answer with the block that exists.
          if (error.code === "23505") {
            const { data: existing } = await supabase
              .from("member_blocks")
              .select("id")
              .eq("blocker_id", userId)
              .eq("blocked_id", blockedId)
              .maybeSingle();
            if (existing) return { id: existing.id };
          }
          if (error.code === "23503") throw apiError(404, "This member is no longer here.");
          throw error;
        },
      }),
      apiDelete({
        name: "unblockMember",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("member_blocks")
            .delete()
            .eq("id", input.id)
            .eq("blocker_id", userId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
