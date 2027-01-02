import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { placeLabel } from "@/lib/api-schemas/app-feed";
import { apiError, apiGet, apiHandlers, apiPut } from "@/lib/api-route";

const HomeChurch = z.object({
  church: z.object({ id: z.uuid(), name: z.string(), place: z.string() }).nullable(),
});

export const Route = createFileRoute("/api/public/app-home-church")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getHomeChurch",
        summary: "The church the member chose as their home church, when it is still listed.",
        output: HomeChurch,
        handler: async ({ supabase, userId }) => {
          const { data: me, error } = await supabase
            .from("profiles")
            .select("home_church_id")
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!me?.home_church_id) return { church: null };
          const { data: church } = await supabase
            .from("churches")
            .select("id, name, city, zip")
            .eq("id", me.home_church_id)
            .eq("status", "active")
            .maybeSingle();
          return {
            church: church ? { id: church.id, name: church.name, place: placeLabel(church.city, church.zip) } : null,
          };
        },
      }),
      apiPut({
        name: "setHomeChurch",
        summary: "The member chooses one listed church as their home church, or clears the choice.",
        input: z.object({ churchId: z.uuid().nullable() }),
        output: HomeChurch,
        handler: async ({ input, supabase, userId }) => {
          let church: { id: string; name: string; city: string; zip: string } | null = null;
          if (input.churchId) {
            const { data } = await supabase
              .from("churches")
              .select("id, name, city, zip")
              .eq("id", input.churchId)
              .eq("status", "active")
              .maybeSingle();
            if (!data) throw apiError(404, "This church is no longer listed.");
            church = data;
          }
          // Written as the member: the database only lets them change their own profile.
          const { data: saved, error } = await supabase
            .from("profiles")
            .update({ home_church_id: church?.id ?? null })
            .eq("id", userId)
            .select("id");
          if (error) throw error;
          if (saved.length === 0) throw apiError(404, "Finish setting up your account first.");
          return {
            church: church ? { id: church.id, name: church.name, place: placeLabel(church.city, church.zip) } : null,
          };
        },
      }),
    ),
  },
});
