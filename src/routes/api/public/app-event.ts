import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { CommunityEvent, eventHostAllowed } from "@/lib/api-schemas/app-events";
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
            .select("*,churches!inner(name,owner_id,status,events_approved)")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!r) throw apiError(404, "Event not found.");
          const { blockedBy } = await import("@/lib/blocks.server");
          if ((await blockedBy(supabase, userId)).includes(r.owner_id))
            throw apiError(404, "Event not found.");
          return {
            id: r.id,
            churchId: r.church_id,
            host: r.churches.name,
            title: r.title,
            description: r.description,
            startsAt: r.starts_at,
            timeZone: r.time_zone,
            venue: r.venue,
            city: r.city,
            zip: r.zip,
            canceled: r.status === "canceled",
            mine: r.owner_id === userId,
            canEdit: eventHostAllowed(r.churches, userId ?? ""),
          };
        },
      }),
    ),
  },
});
