import { createFileRoute } from "@tanstack/react-router";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import {
  groupByOwner,
  MinisterList,
  ministerPhotoUrl,
  ownAvatarPath,
} from "@/lib/api-schemas/app-ministers";
import { AreaInput, areaZip } from "@/lib/api-schemas/app-search";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-ministers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMinisters",
        public: true,
        input: AreaInput,
        output: MinisterList,
        handler: async ({ input, supabase, userId, request }) => {
          let query = supabase
            .from("user_ministries")
            .select("id, owner_id, short_title, title, city, zip, icon_id")
            .eq("status", "active");
          // A signed-in member never sees someone they blocked.
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          if (hidden) query = query.not("owner_id", "in", hidden);
          // With an area, only the ministries offered there; a person's page still reads the whole list.
          const zip = areaZip(input.zip);
          if (zip) query = query.ilike("zip", `${zip}%`);
          const { data, error } = await query
            .order("updated_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;

          const people = groupByOwner(
            data.map((row) => ({
              id: row.id,
              owner_id: row.owner_id,
              title: row.short_title || row.title || "",
              icon_id: row.icon_id ?? null,
              place: placeLabel(row.city, row.zip),
            })),
          );

          // Names and pictures are read as the caller: the database shows member profiles to
          // signed-in members only, so a visitor gets the icons without them.
          const ownerIds = people.map((person) => person.ownerId);
          const { data: profiles } = ownerIds.length
            ? await supabase
                .from("profiles")
                .select("id, display_name, avatar_url")
                .in("id", ownerIds)
            : { data: [] };
          const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

          // Only pictures of profiles the caller could read are signed, each from its member's own folder.
          const pathByOwner = new Map<string, string>();
          for (const p of profiles ?? []) {
            const path = ownAvatarPath(p.id, p.avatar_url);
            if (path) pathByOwner.set(p.id, path);
          }

          return {
            people: people.map((person) => ({
              id: person.id,
              name: profileById.get(person.ownerId)?.display_name?.trim() || null,
              photoUrl: pathByOwner.has(person.ownerId)
                ? ministerPhotoUrl(person.id, request.url)
                : null,
              place: person.place,
              offers: person.offers,
            })),
          };
        },
      }),
    ),
  },
});
