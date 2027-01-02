import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ProfileEventInput } from "@/lib/api-schemas/app-audience";
import { localEventTime } from "@/lib/api-schemas/app-events";
import { apiDelete, apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-profile-events")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createProfileEvent",
        summary:
          "Any member adds an event of their own. It shows on their profile only, never in Community events or on a church page.",
        input: ProfileEventInput,
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const startsAt = localEventTime(input.localTime, input.timeZone);
          if (!startsAt || Date.parse(startsAt) <= Date.now())
            throw apiError(400, "Choose a valid future date, time and time zone.");
          const { data, error } = await supabase
            .from("profile_events")
            .insert({
              owner_id: userId,
              title: input.title,
              description: input.description,
              starts_at: startsAt,
              time_zone: input.timeZone,
              venue: input.venue,
              city: input.city,
              zip: input.zip,
            })
            .select("id")
            .single();
          if (error) throw error;
          return data;
        },
      }),
      apiDelete({
        name: "removeProfileEvent",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("profile_events")
            .delete()
            .eq("id", input.id)
            .eq("owner_id", userId)
            .select("id");
          if (error) throw error;
          if (!data.length) throw apiError(404, "Event not found");
          return { ok: true };
        },
      }),
    ),
  },
});
