import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiGet, apiHandlers } from "@/lib/api-route";
export const Route = createFileRoute("/api/public/app-event-hosts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listEventHosts",
        output: z.object({
          churches: z.array(
            z.object({ id: z.uuid(), name: z.string(), city: z.string(), zip: z.string() }),
          ),
        }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("churches")
            .select("id,name,city,zip")
            .eq("owner_id", userId)
            .eq("status", "active")
            .eq("events_approved", true)
            .order("name")
            .order("id")
            .limit(100);
          if (error) throw error;
          return { churches: data ?? [] };
        },
      }),
    ),
  },
});
