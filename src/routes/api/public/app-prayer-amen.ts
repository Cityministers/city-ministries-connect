import { createFileRoute } from "@tanstack/react-router";

import { PrayerPraying, PrayerPrayings } from "@/lib/api-schemas/app-prayers";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-prayer-amen")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "setPrayerPraying",
        summary: "The member says they are praying for a prayer, or takes it back; blocks apply.",
        input: PrayerPraying,
        output: PrayerPrayings,
        handler: async ({ input, supabase, userId }) => {
          const { openPrayer, prayerCounts } = await import("@/lib/prayer-responses.server");
          const prayer = await openPrayer(supabase, userId, input.id);
          if (!prayer) throw apiError(404, "This prayer is no longer listed.");
          if (prayer.ownerId === userId) throw apiError(400, "This is your own prayer.");
          if (input.on) {
            const { blockedBetween } = await import("@/lib/blocks.server");
            if (await blockedBetween(userId, prayer.ownerId))
              throw apiError(403, "You can't do that with this member.");
            const { data: already, error: readError } = await supabase
              .from("post_reactions")
              .select("id")
              .eq("user_id", userId)
              .eq("post_type", "prayer")
              .eq("post_id", prayer.id)
              .limit(1);
            if (readError) throw readError;
            // A second tap changes nothing, and tells the poster nothing new.
            if (already.length === 0) {
              const { error } = await supabase
                .from("post_reactions")
                .insert({ user_id: userId, post_type: "prayer", post_id: prayer.id, kind: "like" });
              if (error && error.code !== "23505") throw error;
              const { notifyUser, displayNameOf } = await import("@/lib/social.server");
              await notifyUser({
                userId: prayer.ownerId,
                actorId: userId,
                kind: "like",
                title: `${await displayNameOf(userId)} is praying for "${prayer.title}"`,
                link: "/profile?tab=posts",
              });
            }
          } else {
            const { error } = await supabase
              .from("post_reactions")
              .delete()
              .eq("user_id", userId)
              .eq("post_type", "prayer")
              .eq("post_id", prayer.id);
            if (error) throw error;
          }
          const counts = await prayerCounts([prayer.id]);
          return { praying: counts.get(prayer.id)?.praying ?? 0, prayed: input.on };
        },
      }),
    ),
  },
});
