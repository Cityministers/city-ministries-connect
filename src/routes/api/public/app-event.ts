import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { CommunityEvent } from "@/lib/api-schemas/app-events";
export const Route = createFileRoute("/api/public/app-event")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getCommunityEvent",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: CommunityEvent,
        handler: async ({ input, supabase, userId }) => {
          const { data: r, error } = await supabase
            .from("community_events")
            .select("*,churches!inner(name,owner_id,status,events_approved,avatar_url)")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!r) throw apiError(404, "Event not found.");
          const { blockedBy } = await import("@/lib/blocks.server");
          if ((await blockedBy(supabase, userId)).includes(r.owner_id))
            throw apiError(404, "Event not found.");
          const { showEvents } = await import("@/lib/events.server");
          const [event] = await showEvents(supabase, userId, [r]);
          if (!event) throw apiError(404, "Event not found.");
          return event;
        },
      }),
    ),
  },
});
