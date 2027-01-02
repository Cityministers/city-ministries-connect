import { createFileRoute } from "@tanstack/react-router";

import { ShotAmen, ShotAmens } from "@/lib/api-schemas/app-shots";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-shot-amen")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "setShotAmen",
        input: ShotAmen,
        output: ShotAmens,
        handler: async ({ input, supabase, userId }) => {
          const { openShot, shotCounts } = await import("@/lib/shots.server");
          const shot = await openShot(supabase, userId, input.id);
          if (!shot) throw apiError(404, "This video is no longer here.");
          if (input.on) {
            const { blockedBetween } = await import("@/lib/blocks.server");
            if (await blockedBetween(userId, shot.ownerId))
              throw apiError(403, "You can't do that with this member.");
            // Members cannot add this themselves: the block check above has to come first.
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { error } = await supabaseAdmin
              .from("shot_amens")
              .insert({ video_id: shot.id, giver_id: userId });
            // A second Amen changes nothing.
            if (error && error.code !== "23505") throw error;
          } else {
            const { error } = await supabase
              .from("shot_amens")
              .delete()
              .eq("video_id", shot.id)
              .eq("giver_id", userId);
            if (error) throw error;
          }
          const counts = await shotCounts([shot.id]);
          return { amens: counts.get(shot.id)?.amens ?? 0, amened: input.on };
        },
      }),
    ),
  },
});
