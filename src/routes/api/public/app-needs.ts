import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AppPost, placeLabel } from "@/lib/api-schemas/app-feed";
import { SearchInput, searchClause, searchTerm } from "@/lib/api-schemas/app-search";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-needs")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNeeds",
        public: true,
        input: SearchInput,
        output: z.object({ posts: z.array(AppPost) }),
        handler: async ({ input, supabase }) => {
          const term = searchTerm(input.q);
          let query = supabase
            .from("user_needs")
            .select("id, owner_id, short_title, title, description, city, zip, lat, lng")
            .eq("status", "active");
          if (term) {
            // Needs are not tied to a church, so a church search looks everywhere.
            const by = input.by === "church" ? "any" : (input.by ?? "any");
            query = query.or(searchClause(term, by, { names: ["short_title", "title"], text: ["description"] }));
          }
          const { data, error } = await query
            .order("updated_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          const ownerIds = [...new Set(data.map((row) => row.owner_id))];
          const { data: profiles } = ownerIds.length
            ? await supabase.from("profiles").select("id, display_name").in("id", ownerIds)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          return {
            posts: data.map((row) => ({
              id: row.id,
              title: row.short_title || row.title || "",
              body: row.description ?? "",
              place: placeLabel(row.city, row.zip),
              author: nameById.get(row.owner_id) ?? null,
              lat: row.lat,
              lng: row.lng,
              verseRef: null,
              verseText: null,
            })),
          };
        },
      }),
    ),
  },
});
