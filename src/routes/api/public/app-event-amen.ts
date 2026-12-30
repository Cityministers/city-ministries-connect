import { createFileRoute } from "@tanstack/react-router";

import { EventAmen, EventAmens } from "@/lib/api-schemas/app-events";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-event-amen")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "setEventAmen",
        input: EventAmen,
        output: EventAmens,
        handler: async ({ input, supabase, userId }) => {
          const { openEvent } = await import("@/lib/events.server");
          const event = await openEvent(supabase, userId, input.id);
          if (!event) throw apiError(404, "This event is no longer available.");
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          if (input.on) {
            const { blockedBetween } = await import("@/lib/blocks.server");
            if (await blockedBetween(userId, event.ownerId))
              throw apiError(403, "You can't do that with this member.");
            // Members cannot add this themselves: the block check above has to come first.
            const { error } = await supabaseAdmin
              .from("event_amens")
              .insert({ event_id: event.id, giver_id: userId });
            // A second Amen changes nothing.
            if (error && error.code !== "23505") throw error;
          } else {
            const { error } = await supabase
              .from("event_amens")
              .delete()
              .eq("event_id", event.id)
              .eq("giver_id", userId);
            if (error) throw error;
          }
          // The total only; no member's Amen is read out.
          const { data, error } = await supabaseAdmin.rpc("event_counts", { ids: [event.id] });
          if (error) throw error;
          return { amens: data[0]?.amens ?? 0, amened: input.on };
        },
      }),
    ),
  },
});
