import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { mediaPaths } from "@/lib/api-schemas/app-church";
import { ChurchDetailsChange, ChurchEditing } from "@/lib/api-schemas/app-church-edit";
import { apiError, apiGet, apiHandlers, apiPut } from "@/lib/api-route";

const NOT_YOURS = "Only the church itself can change its page.";

export const Route = createFileRoute("/api/public/app-church-edit")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getChurchEditing",
        summary: "A church's details and its photos and videos, for the church itself to edit.",
        input: z.object({ id: z.uuid() }),
        output: ChurchEditing,
        handler: async ({ input, supabase, userId }) => {
          const { ownedChurch, signChurchMedia } = await import("@/lib/church-profile.server");
          const church = await ownedChurch(supabase, userId, input.id);
          if (!church) throw apiError(403, NOT_YOURS);
          const media = mediaPaths(church.avatar_url, church.gallery);
          const urlByPath = await signChurchMedia(media.map((m) => m.path));
          return {
            details: {
              id: church.id,
              name: church.name,
              description: church.description ?? "",
              address: church.address ?? "",
              city: church.city ?? "",
              zip: church.zip ?? "",
              serviceTimes: church.service_times ?? "",
              phone: church.phone ?? "",
              website: church.website ?? "",
            },
            media: media
              .map((m) => ({ id: m.path, url: urlByPath.get(m.path) ?? "", video: m.kind === "video" }))
              .filter((m) => m.url.length > 0),
          };
        },
      }),
      apiPut({
        name: "updateChurchDetails",
        summary: "The church changes its name, description, address, service times, phone or website.",
        input: ChurchDetailsChange,
        output: z.object({
          ok: z.boolean(),
          /** False when the address could not be found, so the church has no map pin yet. */
          located: z.boolean(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const { ownedChurch } = await import("@/lib/church-profile.server");
          const church = await ownedChurch(supabase, userId, input.id);
          if (!church) throw apiError(403, NOT_YOURS);
          // An edited address is looked up again so the pin follows the building, as on the website.
          const { geocodeChurch } = await import("@/lib/geocode.server");
          const point = await geocodeChurch(input.address, input.city, input.zip, church.country_code ?? "US");
          const { data, error } = await supabase
            .from("churches")
            .update({
              name: input.name,
              description: input.description,
              address: input.address,
              city: input.city,
              zip: input.zip,
              service_times: input.serviceTimes,
              phone: input.phone,
              website: input.website,
              lat: point?.lat ?? null,
              lng: point?.lng ?? null,
            })
            .eq("id", church.id)
            .eq("owner_id", userId)
            .select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(403, NOT_YOURS);
          return { ok: true, located: Boolean(point) };
        },
      }),
    ),
  },
});
