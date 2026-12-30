import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AppPost, placeLabel } from "@/lib/api-schemas/app-feed";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-ministries")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMinistries",
        public: true,
        output: z.object({ posts: z.array(AppPost) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("user_ministries")
            .select("id, owner_id, short_title, title, description, city, zip, lat, lng, icon_id, motivation_ref, motivation_text")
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
              verseRef: row.motivation_ref ?? null,
              verseText: row.motivation_text ?? null,
              wayId: row.icon_id ?? null,
            })),
          };
        },
      }),
    ),
  },
});
