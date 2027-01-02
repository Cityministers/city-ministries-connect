import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { AppPost, placeLabel } from "@/lib/api-schemas/app-feed";
import { SearchInput, searchClause, searchTerm, waysMatching } from "@/lib/api-schemas/app-search";
import { ministries } from "@/data/ministries";
import { Created, hasPlace, needIcon, NewNeed } from "@/lib/api-schemas/app-posting";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-needs")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNeeds",
        public: true,
        input: SearchInput,
        output: z.object({ posts: z.array(AppPost) }),
        handler: async ({ input, supabase, userId, request }) => {
          const term = searchTerm(input.q);
          let query = supabase
            .from("user_needs")
            .select("id, owner_id, short_title, title, description, city, zip, lat, lng, category")
            .eq("status", "active")
            // A profile-only post stays off the boards, for its owner too.
            .neq("audience", "profile");
          if (term) {
            // Needs are not tied to a church, so a church search looks everywhere.
            const by = input.by === "church" ? "any" : (input.by ?? "any");
            const clause = searchClause(term, by, { names: ["short_title", "title"], text: ["description"] });
            // A need is filed under an icon: searching that icon's title finds it too.
            const icons = by === "any" || by === "name" ? waysMatching(term, ministries) : [];
            query = query.or(icons.length ? `${clause},category.in.(${icons.join(",")})` : clause);
          }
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
          const who = await postAuthors(supabase, userId, request.url, "need", data);
          return {
            posts: data.map((row) => ({
              id: row.id,
              title: row.short_title || row.title || "",
              body: row.description ?? "",
              place: placeLabel(row.city, row.zip),
              ...who.get(row.id)!,
              lat: row.lat,
              lng: row.lng,
              verseRef: null,
              verseText: null,
              wayId: row.category,
            })),
          };
        },
      }),
      apiPost({
        name: "createNeed",
        input: NewNeed,
        output: Created,
        handler: async ({ input, supabase, userId, getUser }) => {
          if (!hasPlace(input.city, input.zip)) throw apiError(400, "Enter a city or postal code.");
          // The website's rule: only a confirmed email may post a need.
          const user = await getUser();
          if (!user?.emailVerified) throw apiError(403, "Confirm your email before posting a need.");
          const icon = needIcon(
            input.wayId,
            ministries.map((m) => m.id),
          );
          if (icon === undefined) throw apiError(400, "Choose one of the icons.");
          const { memberCountry, pinFor } = await import("@/lib/app-place.server");
          const country = await memberCountry(supabase, userId);
          const pin = await pinFor(input.city, input.zip, country);
          const { audienceOf } = await import("@/lib/audience.server");
          const where = await audienceOf(supabase, userId, input.audience);
          const { data: row, error } = await supabase
            .from("user_needs")
            .insert({
              owner_id: userId,
              audience: where.audience,
              audience_church_id: where.churchId,
              short_title: input.title,
              title: input.title,
              description: input.description,
              city: input.city,
              zip: input.zip,
              category: icon,
              country_code: country,
              lat: pin?.lat ?? null,
              lng: pin?.lng ?? null,
            })
            .select("id")
            .single();
          if (error) throw error;

          // Let neighbors in the same city or postal code know, as the website does.
          const { neighborsOf, notifyUser } = await import("@/lib/social.server");
          // Only a public need is announced; a church-only or profile-only one stays where it was put.
          for (const uid of where.audience === "public" ? await neighborsOf(input.city, input.zip) : []) {
            await notifyUser({
              userId: uid,
              actorId: userId,
              kind: "need",
              title: `New need nearby: ${input.title}`,
              body: `${input.city || input.zip} — ${input.description.slice(0, 120)}`,
              link: "/needs",
            });
          }
          return { id: row.id, pending: false };
        },
      }),
    ),
  },
});
