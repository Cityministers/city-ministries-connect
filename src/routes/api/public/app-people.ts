import { createFileRoute } from "@tanstack/react-router";

import { MinisterRef, SetAmen, SetFollow, Ties } from "@/lib/api-schemas/app-people";
import { apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

const GONE = "This person isn't offering anything right now.";

export const Route = createFileRoute("/api/public/app-people")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMinisterTies",
        public: true,
        input: MinisterRef,
        output: Ties,
        handler: async ({ input, supabase, userId }) => {
          const { ministerOwner, tiesFor } = await import("@/lib/people.server");
          const ownerId = await ministerOwner(supabase, input.id);
          if (!ownerId) throw apiError(404, GONE);
          const { blockedBy } = await import("@/lib/blocks.server");
          if ((await blockedBy(supabase, userId)).includes(ownerId)) throw apiError(404, GONE);
          return tiesFor(supabase, userId, ownerId);
        },
      }),
      apiPost({
        name: "setAmen",
        input: SetAmen,
        output: Ties,
        handler: async ({ input, supabase, userId }) => {
          const { ministerOwner, tiesFor } = await import("@/lib/people.server");
          const ownerId = await ministerOwner(supabase, input.id);
          if (!ownerId) throw apiError(404, GONE);
          if (ownerId === userId) throw apiError(400, "This is your own page.");
          if (input.on) {
            const { blockedBetween } = await import("@/lib/blocks.server");
            if (await blockedBetween(userId, ownerId))
              throw apiError(403, "You can't do that with this member.");
            // Members cannot add this themselves: the block check above has to come first.
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { error } = await supabaseAdmin
              .from("member_amens")
              .insert({ giver_id: userId, member_id: ownerId });
            // A second Amen changes nothing.
            if (error && error.code !== "23505") throw error;
          } else {
            const { error } = await supabase
              .from("member_amens")
              .delete()
              .eq("giver_id", userId)
              .eq("member_id", ownerId);
            if (error) throw error;
          }
          return tiesFor(supabase, userId, ownerId);
        },
      }),
      apiPatch({
        name: "setFollow",
        input: SetFollow,
        output: Ties,
        handler: async ({ input, supabase, userId }) => {
          const { ministerOwner, tiesFor } = await import("@/lib/people.server");
          const ownerId = await ministerOwner(supabase, input.id);
          if (!ownerId) throw apiError(404, GONE);
          if (ownerId === userId) throw apiError(400, "This is your own page.");
          const mine = () =>
            supabase
              .from("follows")
              .select("id")
              .eq("user_id", userId)
              .eq("target_type", "user")
              .eq("target_id", ownerId);
          if (input.on) {
            const { blockedBetween } = await import("@/lib/blocks.server");
            if (await blockedBetween(userId, ownerId))
              throw apiError(403, "You can't do that with this member.");
            const { data: existing, error: readError } = await mine().limit(1);
            if (readError) throw readError;
            if (existing.length === 0) {
              const { error } = await supabase
                .from("follows")
                .insert({ user_id: userId, target_type: "user", target_id: ownerId });
              if (error && error.code !== "23505") throw error;
            }
          } else {
            const { error } = await supabase
              .from("follows")
              .delete()
              .eq("user_id", userId)
              .eq("target_type", "user")
              .eq("target_id", ownerId);
            if (error) throw error;
          }
          return tiesFor(supabase, userId, ownerId);
        },
      }),
    ),
  },
});
