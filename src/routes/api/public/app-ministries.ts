import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { AppPost, placeLabel } from "@/lib/api-schemas/app-feed";
import { Created, hasPlace, NewMinistry } from "@/lib/api-schemas/app-posting";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-ministries")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMinistries",
        public: true,
        output: z.object({ posts: z.array(AppPost) }),
        handler: async ({ supabase, userId, request }) => {
          let query = supabase
            .from("user_ministries")
            .select("id, owner_id, short_title, title, description, city, zip, lat, lng, icon_id, motivation_ref, motivation_text")
            .eq("status", "active")
            // A profile-only post stays off the boards, for its owner too.
            .neq("audience", "profile");
          // A signed-in member never sees posts from someone they blocked.
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          if (hidden) query = query.not("owner_id", "in", hidden);
          const { data, error } = await query
            .order("updated_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          const { postAuthors } = await import("@/lib/people.server");
          const who = await postAuthors(supabase, userId, request.url, "ministry", data);
          return {
            posts: data.map((row) => ({
              id: row.id,
              title: row.short_title || row.title || "",
              body: row.description ?? "",
              place: placeLabel(row.city, row.zip),
              ...who.get(row.id)!,
              lat: row.lat,
              lng: row.lng,
              verseRef: row.motivation_ref ?? null,
              verseText: row.motivation_text ?? null,
              wayId: row.icon_id ?? null,
            })),
          };
        },
      }),
      apiPost({
        name: "createMinistry",
        input: NewMinistry,
        output: Created,
        handler: async ({ input, supabase, userId }) => {
          if (!hasPlace(input.city, input.zip)) throw apiError(400, "Enter a city or postal code.");
          const { memberCountry, pinFor } = await import("@/lib/app-place.server");
          const country = await memberCountry(supabase, userId);
          const pin = await pinFor(input.city, input.zip, country);
          const { audienceOf } = await import("@/lib/audience.server");
          const where = await audienceOf(supabase, userId, input.audience);
          const { data: row, error } = await supabase
            .from("user_ministries")
            .insert({
              owner_id: userId,
              audience: where.audience,
              audience_church_id: where.churchId,
              short_title: input.title,
              title: input.title,
              description: input.description,
              city: input.city,
              zip: input.zip,
              country_code: country,
              icon_id: input.wayId || null,
              lat: pin?.lat ?? null,
              lng: pin?.lng ?? null,
              motivation_ref: input.verseRef || null,
              motivation_text: input.verseRef ? input.verseText || null : null,
            })
            .select("id")
            .single();
          if (error) throw error;

          // The poster's own record of what they posted, as the website keeps. Only ever written for the caller.
          const place = [input.city, input.zip].filter(Boolean).join(" ").trim();
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await supabaseAdmin.from("notifications").insert({
            user_id: userId,
            kind: "post_live",
            title: "Your ministry is live",
            body: `${input.title}${place ? ` — ${place}` : ""}`,
            link: `/map?place=${encodeURIComponent(place)}&new=${row.id}`,
          });
          return { id: row.id, pending: false };
        },
      }),
    ),
  },
});
