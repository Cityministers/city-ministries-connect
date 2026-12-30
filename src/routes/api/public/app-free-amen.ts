import { createFileRoute } from "@tanstack/react-router";

import { FreeAmen, FreeAmens } from "@/lib/api-schemas/app-free";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-free-amen")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "setFreeAmen",
        input: FreeAmen,
        output: FreeAmens,
        handler: async ({ input, supabase, userId }) => {
          const { openFreeItem, freeCounts } = await import("@/lib/free-items.server");
          const item = await openFreeItem(supabase, userId, input.id);
          if (!item) throw apiError(404, "This item is no longer listed.");
          if (input.on) {
            const { blockedBetween } = await import("@/lib/blocks.server");
            if (await blockedBetween(userId, item.ownerId))
              throw apiError(403, "You can't do that with this member.");
            // Members cannot add this themselves: the block check above has to come first.
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { error } = await supabaseAdmin
              .from("free_item_amens")
              .insert({ item_id: item.id, giver_id: userId });
            // A second Amen changes nothing.
            if (error && error.code !== "23505") throw error;
          } else {
            const { error } = await supabase
              .from("free_item_amens")
              .delete()
              .eq("item_id", item.id)
              .eq("giver_id", userId);
            if (error) throw error;
          }
          const counts = await freeCounts([item.id]);
          return { amens: counts.get(item.id)?.amens ?? 0, amened: input.on };
        },
      }),
    ),
  },
});
