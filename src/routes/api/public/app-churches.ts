import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AppChurch, placeLabel } from "@/lib/api-schemas/app-feed";
import { SearchInput, searchClause, searchTerm } from "@/lib/api-schemas/app-search";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-churches")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listChurches",
        public: true,
        input: SearchInput,
        output: z.object({ churches: z.array(AppChurch) }),
        handler: async ({ input, supabase }) => {
          const term = searchTerm(input.q);
          let query = supabase
            .from("churches")
            .select("id, name, description, icon_id, address, city, zip, lat, lng, service_times, phone, website")
            .eq("status", "active");
          if (term) {
            const by = input.by === "church" ? "name" : (input.by ?? "any");
            query = query.or(searchClause(term, by, { names: ["name"], text: ["description", "address"] }));
          }
          const { data, error } = await query
            .order("name", { ascending: true })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          return {
            churches: data.map((row) => ({
              id: row.id,
              name: row.name,
              description: row.description ?? "",
              place: placeLabel(row.city, row.zip),
              address: row.address ?? null,
              serviceTimes: typeof row.service_times === "string" ? row.service_times : null,
              phone: row.phone ?? null,
              website: row.website ?? null,
              iconId: row.icon_id ?? null,
              lat: row.lat,
              lng: row.lng,
            })),
          };
        },
      }),
    ),
  },
});
