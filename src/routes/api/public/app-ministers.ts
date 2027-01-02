import { createFileRoute } from "@tanstack/react-router";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import {
  groupByOwner,
  MinisterList,
  ministerPhotoUrl,
  ownAvatarPath,
} from "@/lib/api-schemas/app-ministers";
import {
  afterClause,
  AreaDetailInput,
  areaZip,
  nextPage,
  PageInput,
  SearchInput,
  searchClause,
  searchTerm,
} from "@/lib/api-schemas/app-search";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-ministers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMinisters",
        public: true,
        input: AreaDetailInput.extend({ ...SearchInput.shape, ...PageInput.shape }),
        output: MinisterList,
        handler: async ({ input, supabase, userId, request }) => {
          let query = supabase
            .from("user_ministries")
            .select("id, owner_id, short_title, title, city, zip, icon_id, updated_at")
            .eq("status", "active")
            // A profile-only post stays off the boards, for its owner too.
            .neq("audience", "profile");
          // A signed-in member never sees someone they blocked.
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          if (hidden) query = query.not("owner_id", "in", hidden);
          // Resolve the selected active post as the caller, even when it is outside the shelf.
          let selected: {
            id: string;
            owner_id: string;
            short_title: string | null;
            title: string | null;
            city: string | null;
            zip: string | null;
            icon_id: string | null;
          } | null = null;
          // Someone with no ministry posted still has a page: their name and picture, nothing offered.
          let member: string | null = null;
          if (input.id?.startsWith("u.")) {
            const { personOwner } = await import("@/lib/people.server");
            member = await personOwner(supabase, input.id);
            if (!member || (await blockedBy(supabase, userId)).includes(member)) return { people: [] };
            query = query.eq("owner_id", member);
          } else if (input.id) {
            let lookup = supabase
              .from("user_ministries")
              .select("id, owner_id, short_title, title, city, zip, icon_id")
              .eq("id", input.id)
              .eq("status", "active");
            if (hidden) lookup = lookup.not("owner_id", "in", hidden);
            const result = await lookup.maybeSingle();
            if (result.error) throw result.error;
            selected = result.data;
            if (!selected) return { people: [] };
            query = query.eq("owner_id", selected.owner_id);
          }
          // Area filters apply only to shelves, not to a selected person's other offers.
          const zip = areaZip(input.zip);
          if (zip && !input.id) query = query.ilike("zip", `${zip}%`);
          const term = input.id ? "" : searchTerm(input.q);
          if (term) {
            const by = input.by ?? "any";
            // Names are read as the caller: private profiles simply do not join the search.
            const matchingOwners =
              by === "name" || by === "any"
                ? (
                    await supabase
                      .from("profiles")
                      .select("id")
                      .ilike("display_name", `%${term}%`)
                      .limit(200)
                  ).data ?? []
                : [];
            const matchingIds = matchingOwners.map((row) => row.id);
            if (by === "name") {
              if (matchingIds.length === 0) return { people: [], next: null };
              query = query.in("owner_id", matchingIds);
            } else {
              const clause =
                by === "ministry"
                  ? searchClause(term, "name", { names: ["short_title", "title"], text: [] })
                  : searchClause(term, by, {
                      names: ["short_title", "title"],
                      text: [],
                    });
              query = query.or(
                matchingIds.length
                  ? `${clause},owner_id.in.(${matchingIds.join(",")})`
                  : clause,
              );
            }
          }
          const after = input.id ? "" : afterClause(input.after, "updated_at", true);
          if (after) query = query.or(after);
          const { data, error } = await query
            .order("updated_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;

          const rows = data ?? [];
          const grouped = groupByOwner(
            (selected ? [selected, ...rows.filter((row) => row.id !== selected.id)] : rows).map(
              (row) => ({
                id: row.id,
                owner_id: row.owner_id,
                title: row.short_title || row.title || "",
                icon_id: row.icon_id ?? null,
                place: placeLabel(row.city, row.zip),
              }),
            ),
          );

          // A member's page keeps the name it was opened under, whatever they have posted since.
          const people = member
            ? [
                {
                  id: input.id ?? "",
                  ownerId: member,
                  place: grouped[0]?.place ?? "",
                  offers: grouped[0]?.offers ?? [],
                },
              ]
            : grouped;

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
            next: input.id ? null : nextPage(rows, 200, (row) => row.updated_at),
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
