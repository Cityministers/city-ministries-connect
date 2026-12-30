import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AppPost, placeLabel } from "@/lib/api-schemas/app-feed";
import { SearchInput, searchClause, searchTerm } from "@/lib/api-schemas/app-search";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-prayers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPrayers",
        public: true,
        input: SearchInput,
        output: z.object({ posts: z.array(AppPost) }),
        handler: async ({ input, supabase }) => {
          const term = searchTerm(input.q);
          const by = input.by ?? "any";
          let query = supabase
            .from("prayers")
            .select("id, owner_id, short_title, body, city, zip, lat, lng, anonymous")
            .eq("status", "active");
          if (term) {
            // A prayer on a church's prayer wall is found by that church's name.
            let wall = "";
            if (by === "church" || by === "any") {
              const { data: found, error: churchError } = await supabase
                .from("churches")
                .select("id")
                .eq("status", "active")
                .ilike("name", `%${term}%`)
                .order("id", { ascending: true })
                .limit(50);
              if (churchError) throw churchError;
              if (found.length > 0) wall = `church_id.in.(${found.map((c) => c.id).join(",")})`;
            }
            if (by === "church") {
              if (!wall) return { posts: [] };
              query = query.or(wall);
            } else {
              const clause = searchClause(term, by, { names: ["short_title"], text: ["body"] });
              query = query.or(wall ? `${clause},${wall}` : clause);
            }
          }
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          // An anonymous prayer never carries its author's name to the phone.
          const ownerIds = [...new Set(data.filter((row) => !row.anonymous).map((row) => row.owner_id))];
          const { data: profiles } = ownerIds.length
            ? await supabase.from("profiles").select("id, display_name").in("id", ownerIds)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          return {
            posts: data.map((row) => ({
              id: row.id,
              title: row.short_title ?? "",
              body: row.body ?? "",
              place: placeLabel(row.city, row.zip),
              author: row.anonymous ? null : (nameById.get(row.owner_id) ?? null),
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
