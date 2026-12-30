import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { FreeListing, NewFreeItem } from "@/lib/api-schemas/app-church";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-free-items")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFreeItems",
        summary: "The newest things being given away: members' own items and those in churches' open Free sections.",
        public: true,
        output: z.object({ items: z.array(FreeListing) }),
        handler: async ({ supabase, userId }) => {
          // Row-level security leaves out items in a Free section the caller may not see.
          let query = supabase
            .from("church_free_items")
            .select("id, owner_id, church_id, title, description, photo_path, city, zip")
            .eq("status", "active");
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          if (hidden) query = query.not("owner_id", "in", hidden);
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(30);
          if (error) throw error;

          const ownerIds = [...new Set(data.map((row) => row.owner_id))];
          const churchIds = [...new Set(data.map((row) => row.church_id).filter((id): id is string => Boolean(id)))];
          const [profiles, churches] = await Promise.all([
            ownerIds.length
              ? supabase.from("profiles").select("id, display_name").in("id", ownerIds)
              : Promise.resolve({ data: [] }),
            churchIds.length
              ? supabase.from("churches").select("id, name, city, zip").in("id", churchIds)
              : Promise.resolve({ data: [] }),
          ]);
          const nameById = new Map((profiles.data ?? []).map((p) => [p.id, p.display_name]));
          const churchById = new Map((churches.data ?? []).map((c) => [c.id, c]));
          const { signFreePhotos } = await import("@/lib/free-items.server");
          const photoById = await signFreePhotos(data);

          return {
            items: data.map((row) => {
              const church = row.church_id ? churchById.get(row.church_id) : undefined;
              return {
                id: row.id,
                title: row.title,
                description: row.description,
                giver: nameById.get(row.owner_id) ?? null,
                mine: row.owner_id === userId,
                photoUrl: photoById.get(row.id) ?? null,
                place: church ? placeLabel(church.city, church.zip) : placeLabel(row.city, row.zip),
                church: church ? { id: church.id, name: church.name } : null,
              };
            }),
          };
        },
      }),
      apiPost({
        name: "offerFreeItem",
        summary: "A member offers something at no cost: on their own, or in the Free section of a church they belong to.",
        input: NewFreeItem,
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId, getUser }) => {
          let city = "";
          let zip = "";
          if (!input.churchId) {
            // The same rule as posting a need: only a confirmed email may post to everyone.
            const user = await getUser();
            if (!user?.emailVerified) throw apiError(403, "Confirm your email before posting a free item.");
            const { data: me } = await supabase.from("profiles").select("city, zip").eq("id", userId).maybeSingle();
            city = (me?.city ?? "").slice(0, 80);
            zip = (me?.zip ?? "").slice(0, 20);
          }
          const { storeFreePhoto, removeFreePhoto } = await import("@/lib/free-items.server");
          let photoPath: string | null = null;
          if (input.photo) {
            photoPath = await storeFreePhoto(userId, input.photo);
            if (!photoPath) throw apiError(400, "That photo could not be used. Choose a different one.");
          }
          const { data, error } = await supabase
            .from("church_free_items")
            .insert({
              church_id: input.churchId ?? null,
              owner_id: userId,
              title: input.title,
              description: input.description,
              photo_path: photoPath,
              city,
              zip,
            })
            .select("id")
            .single();
          if (error && photoPath) await removeFreePhoto(photoPath);
          // The database lets only the church and its accepted members add to a church's Free section.
          if (error?.code === "42501") throw apiError(403, "Only members of this church can offer something here.");
          if (error?.code === "23503") throw apiError(404, "This church is no longer listed.");
          if (error) throw error;
          return { id: data.id };
        },
      }),
      apiDelete({
        name: "closeFreeItem",
        summary: "Takes an item off the Free section: its giver marks it as taken, or the church removes it.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          // Row-level security lets only the giver and the church's owner change an item.
          const { data, error } = await supabase
            .from("church_free_items")
            .update({ status: "taken", updated_at: new Date().toISOString() })
            .eq("id", input.id)
            .eq("status", "active")
            .select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "This item is no longer listed.");
          return { ok: true };
        },
      }),
    ),
  },
});
