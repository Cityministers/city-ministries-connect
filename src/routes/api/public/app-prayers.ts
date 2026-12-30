import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { AppPost, placeLabel } from "@/lib/api-schemas/app-feed";
import { SearchInput, searchClause, searchTerm } from "@/lib/api-schemas/app-search";
import { Created, hasPlace, NewPrayer, prayerAuthor, prayerStatus } from "@/lib/api-schemas/app-posting";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-prayers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPrayers",
        public: true,
        input: SearchInput,
        output: z.object({ posts: z.array(AppPost) }),
        handler: async ({ input, supabase, userId }) => {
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
          // A signed-in member never sees posts from someone they blocked.
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          if (hidden) query = query.not("owner_id", "in", hidden);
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
              author: prayerAuthor(row.anonymous, nameById.get(row.owner_id)),
              lat: row.lat,
              lng: row.lng,
              verseRef: null,
              verseText: null,
            })),
          };
        },
      }),
      apiPost({
        name: "createPrayer",
        input: NewPrayer,
        output: Created,
        handler: async ({ input, supabase, userId }) => {
          const { memberCountry, pinFor } = await import("@/lib/app-place.server");
          const country = await memberCountry(supabase, userId);
          let city = input.city;
          let zip = input.zip;
          let pin: { lat: number; lng: number } | null = null;
          if (input.churchId) {
            // A prayer for a church's wall sits where that church is.
            const { data: church } = await supabase
              .from("churches")
              .select("id, city, zip, lat, lng")
              .eq("id", input.churchId)
              .eq("status", "active")
              .maybeSingle();
            if (!church) throw apiError(404, "Church not found");
            city = city || church.city;
            zip = zip || church.zip;
            if (church.lat !== null && church.lng !== null) pin = { lat: church.lat, lng: church.lng };
          } else if (!hasPlace(city, zip)) {
            throw apiError(400, "Enter a city or postal code.");
          }
          pin = pin ?? (await pinFor(city, zip, country));
          const status = prayerStatus(input.churchId);
          const { data: row, error } = await supabase
            .from("prayers")
            .insert({
              owner_id: userId,
              church_id: input.churchId ?? null,
              short_title: input.title,
              body: input.body,
              city,
              zip,
              country_code: country,
              anonymous: input.anonymous,
              lat: pin?.lat ?? null,
              lng: pin?.lng ?? null,
              status,
            })
            .select("id")
            .single();
          if (error) throw error;
          return { id: row.id, pending: status === "pending" };
        },
      }),
    ),
  },
});
