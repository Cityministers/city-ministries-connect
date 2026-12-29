import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AppPost, placeLabel } from "@/lib/api-schemas/app-feed";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-prayers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPrayers",
        public: true,
        output: z.object({ posts: z.array(AppPost) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("prayers")
            .select("id, owner_id, short_title, body, city, zip, lat, lng, anonymous")
            .eq("status", "active")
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
