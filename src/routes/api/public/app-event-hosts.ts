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
          // The caller's own churches and the ones that made them a moderator.
          const { data: moderating, error: memberError } = await supabase
            .from("church_members")
            .select("church_id")
            .eq("user_id", userId)
            .eq("role", "moderator")
            .eq("status", "approved")
            .limit(100);
          if (memberError) throw memberError;
          const ids = moderating.map((m) => m.church_id);
          const { data, error } = await supabase
            .from("churches")
            .select("id,name,city,zip")
            .or(ids.length ? `owner_id.eq.${userId},id.in.(${ids.join(",")})` : `owner_id.eq.${userId}`)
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
