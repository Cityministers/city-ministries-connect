import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ownPhoto } from "@/lib/api-schemas/app-church";
import { MY_UPLOAD_LIMIT, MyUploads } from "@/lib/api-schemas/app-my-uploads";
import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-my-uploads")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyUploads",
        summary: "The member's own shots and free items, for their account page.",
        output: MyUploads,
        handler: async ({ supabase, userId, request }) => {
          const { SHOT_COLUMNS, showShots } = await import("@/lib/shots.server");
          const [videos, free] = await Promise.all([
            supabase
              .from("neighborhood_videos")
              .select(SHOT_COLUMNS)
              .eq("owner_id", userId)
              .order("created_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(MY_UPLOAD_LIMIT),
            supabase
              .from("church_free_items")
              .select("id, owner_id, church_id, title, photo_path, status")
              .eq("owner_id", userId)
              .in("status", ["active", "pending"])
              .order("created_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(MY_UPLOAD_LIMIT),
          ]);
          if (videos.error) throw videos.error;
          if (free.error) throw free.error;

          const stateById = new Map(videos.data.map((row) => [row.id, row.status]));
          const shots = (await showShots(supabase, userId, videos.data, request.url)).map((shot) => ({
            ...shot,
            state: stateById.get(shot.id) ?? "pending",
          }));

          const churchIds = [
            ...new Set(free.data.map((row) => row.church_id).filter((id): id is string => Boolean(id))),
          ];
          const { data: churches } = churchIds.length
            ? await supabase.from("churches").select("id, name").in("id", churchIds)
            : { data: [] };
          const churchById = new Map((churches ?? []).map((c) => [c.id, c]));
          const { signFreePhotos } = await import("@/lib/free-items.server");
          const photoById = await signFreePhotos(free.data);

          return {
            shots,
            freeItems: free.data.map((row) => {
              const church = row.church_id ? churchById.get(row.church_id) : undefined;
              return {
                id: row.id,
                title: row.title,
                photoUrl: photoById.get(row.id) ?? null,
                state: row.status,
                church: church ? { id: church.id, name: church.name } : null,
              };
            }),
          };
        },
      }),
      apiDelete({
        name: "deleteMyFreeItem",
        summary: "The giver deletes their own free item for good, with its photo, Amens and comments.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // Deleted as the member: the owner check is in the query as well as in the access rules.
          const { data, error } = await supabase
            .from("church_free_items")
            .delete()
            .eq("id", input.id)
            .eq("owner_id", userId)
            .select("id, owner_id, photo_path");
          if (error) throw error;
          const row = data[0];
          if (!row) throw apiError(404, "This item is no longer listed.");
          const path = ownPhoto(row.photo_path, row.owner_id);
          if (path) {
            const { removeFreePhoto } = await import("@/lib/free-items.server");
            await removeFreePhoto(path);
          }
          return { ok: true };
        },
      }),
    ),
  },
});
