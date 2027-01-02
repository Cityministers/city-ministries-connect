import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { ChurchWall, PrayerAction } from "@/lib/api-schemas/app-church-board";
import { ChurchRef } from "@/lib/api-schemas/app-church";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import { prayerAuthor } from "@/lib/api-schemas/app-posting";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-church-prayers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listChurchPrayers",
        summary: "A church's prayer wall: the prayers it approved, newest first.",
        public: true,
        input: ChurchRef,
        output: ChurchWall,
        handler: async ({ input, supabase, userId }) => {
          let query = supabase
            .from("prayers")
            .select("id, owner_id, short_title, body, city, zip, anonymous")
            .eq("church_id", input.churchId)
            .eq("status", "active");
          // A signed-in member never sees prayers from someone they blocked.
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          if (hidden) query = query.not("owner_id", "in", hidden);
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(100);
          if (error) throw error;
          const named = [...new Set(data.filter((p) => !p.anonymous).map((p) => p.owner_id))];
          const { data: profiles } = named.length
            ? await supabase.from("profiles").select("id, display_name").in("id", named)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          const { churchStaff } = await import("@/lib/church-board.server");
          const staffed = userId ? await churchStaff(supabase, userId, input.churchId) : null;
          return {
            prayers: data.map((p) => ({
              id: p.id,
              title: p.short_title ?? "",
              body: p.body ?? "",
              author: prayerAuthor(p.anonymous, nameById.get(p.owner_id)),
              place: placeLabel(p.city, p.zip),
              mine: p.owner_id === userId,
            })),
            canModerate: Boolean(staffed),
          };
        },
      }),
      apiPost({
        name: "moderateChurchPrayer",
        summary: "The church or a moderator approves or declines a waiting prayer, or hides or removes one on the wall.",
        input: PrayerAction,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { moderatePrayer } = await import("@/lib/church-board.server");
          const result = await moderatePrayer(supabase, userId, input);
          if (result === "not-staff") throw apiError(403, "Only the church and its moderators can do this.");
          if (result === "gone") throw apiError(404, "That prayer is no longer there.");
          return { ok: true };
        },
      }),
    ),
  },
});
