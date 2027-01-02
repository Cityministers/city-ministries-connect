import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { NewMyPhoto } from "@/lib/api-schemas/app-posting";
import { apiDelete, apiError, apiHandlers, apiPut } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-my-photo")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "setMyPhoto",
        summary: "Replaces the caller's profile picture; the picture is checked before it is saved.",
        input: NewMyPhoto,
        output: z.object({ photoUrl: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const { storeMyPhoto, signMyPhoto } = await import("@/lib/my-photo.server");
          const path = await storeMyPhoto(userId, input.photo);
          if (!path) throw apiError(400, "That photo could not be used. Choose a different one.");
          const { data, error } = await supabase
            .from("profiles")
            .update({ avatar_url: path })
            .eq("id", userId)
            .select("id")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Add your name and place first.");
          return { photoUrl: await signMyPhoto(userId, path) };
        },
      }),
      apiDelete({
        name: "removeMyPhoto",
        summary: "Takes the caller's profile picture off their profile.",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", userId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
