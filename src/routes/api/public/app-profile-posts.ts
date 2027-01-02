import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ProfilePost } from "@/lib/api-schemas/app-audience";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-profile-posts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProfilePosts",
        summary:
          "The posts a member keeps on their own profile only, for signed-in members who open that profile.",
        input: z.object({ id: z.string().max(80) }),
        output: z.object({ posts: z.array(ProfilePost) }),
        handler: async ({ input, supabase, userId }) => {
          const { personOwner } = await import("@/lib/people.server");
          const owner = await personOwner(supabase, input.id);
          if (!owner) throw apiError(404, "Person not found");
          // Nothing crosses a block, in either direction.
          const { blockedBetween } = await import("@/lib/blocks.server");
          if (owner !== userId && (await blockedBetween(userId, owner))) return { posts: [] };

          // Profile-only posts are closed to every list by the database, so they are read here,
          // for this one member's page, once the caller is known and not blocked.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const own = { owner_id: owner, audience: "profile", status: "active" } as const;
          const [ministries, needs, prayers, free, events] = await Promise.all([
            supabaseAdmin
              .from("user_ministries")
              .select("id, short_title, title, description, city, zip, icon_id, updated_at")
              .match(own)
              .order("updated_at", { ascending: false })
              .limit(50),
            supabaseAdmin
              .from("user_needs")
              .select("id, short_title, title, description, city, zip, category, updated_at")
              .match(own)
              .order("updated_at", { ascending: false })
              .limit(50),
            supabaseAdmin
              .from("prayers")
              .select("id, short_title, body, city, zip, updated_at")
              .match(own)
              .eq("anonymous", false)
              .order("updated_at", { ascending: false })
              .limit(50),
            supabaseAdmin
              .from("church_free_items")
              .select("id, owner_id, title, description, city, zip, photo_path, updated_at")
              .match(own)
              .eq("anonymous", false)
              .order("updated_at", { ascending: false })
              .limit(50),
            supabaseAdmin
              .from("profile_events")
              .select("id, title, description, starts_at, time_zone, venue, city, zip")
              .eq("owner_id", owner)
              .eq("status", "active")
              .gte("starts_at", new Date().toISOString())
              .order("starts_at", { ascending: true })
              .limit(50),
          ]);
          for (const read of [ministries, needs, prayers, free, events]) if (read.error) throw read.error;
          const { signFreePhotos } = await import("@/lib/free-items.server");
          const photos = await signFreePhotos(free.data ?? []);
          const noEvent = { startsAt: null, timeZone: null, venue: null };
          return {
            posts: [
              ...(events.data ?? []).map((row) => ({
                id: row.id,
                kind: "event" as const,
                title: row.title,
                body: row.description,
                place: placeLabel(row.city, row.zip),
                wayId: null,
                photoUrl: null,
                startsAt: row.starts_at,
                timeZone: row.time_zone,
                venue: row.venue,
              })),
              ...(free.data ?? []).map((row) => ({
                id: row.id,
                kind: "free" as const,
                title: row.title,
                body: row.description ?? "",
                place: placeLabel(row.city, row.zip),
                wayId: null,
                photoUrl: photos.get(row.id) ?? null,
                ...noEvent,
              })),
              ...(ministries.data ?? []).map((row) => ({
                id: row.id,
                kind: "ministry" as const,
                title: row.short_title || row.title || "",
                body: row.description ?? "",
                place: placeLabel(row.city, row.zip),
                wayId: row.icon_id ?? null,
                photoUrl: null,
                ...noEvent,
              })),
              ...(needs.data ?? []).map((row) => ({
                id: row.id,
                kind: "need" as const,
                title: row.short_title || row.title || "",
                body: row.description ?? "",
                place: placeLabel(row.city, row.zip),
                wayId: row.category ?? null,
                photoUrl: null,
                ...noEvent,
              })),
              ...(prayers.data ?? []).map((row) => ({
                id: row.id,
                kind: "prayer" as const,
                title: row.short_title ?? "",
                body: row.body ?? "",
                place: placeLabel(row.city, row.zip),
                wayId: null,
                photoUrl: null,
                ...noEvent,
              })),
            ],
          };
        },
      }),
    ),
  },
});
