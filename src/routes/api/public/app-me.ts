import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { EditMe, hasPlace, Me } from "@/lib/api-schemas/app-posting";
import { apiDelete, apiError, apiGet, apiHandlers, apiPut } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: Me,
        handler: async ({ supabase, userId, getUser }) => {
          const user = await getUser();
          const { data } = await supabase
            .from("profiles")
            .select("display_name, city, zip, onboarded_at, avatar_url")
            .eq("id", userId)
            .maybeSingle();
          const { signMyPhoto } = await import("@/lib/my-photo.server");
          return {
            photoUrl: await signMyPhoto(userId, data?.avatar_url),
            id: userId,
            email: user?.email ?? "",
            emailConfirmed: user?.emailVerified ?? false,
            name: data?.display_name ?? "",
            city: data?.city ?? "",
            zip: data?.zip ?? "",
            onboarded: Boolean(data?.onboarded_at),
          };
        },
      }),
      apiPut({
        name: "updateMe",
        input: EditMe,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (!hasPlace(input.city, input.zip)) throw apiError(400, "Enter a city or postal code.");
          const { data: existing } = await supabase
            .from("profiles")
            .select("onboarded_at")
            .eq("id", userId)
            .maybeSingle();
          // Upsert: an account from before the sign-up trigger may have no row yet.
          const { data: saved, error } = await supabase
            .from("profiles")
            .upsert(
              {
                id: userId,
                display_name: input.name,
                city: input.city,
                zip: input.zip,
                onboarded_at: existing?.onboarded_at ?? new Date().toISOString(),
              },
              { onConflict: "id" },
            )
            .select("id")
            .maybeSingle();
          if (error) throw error;
          if (!saved) throw apiError(500, "Could not save");
          return { ok: true };
        },
      }),
      apiDelete({
        name: "deleteMyAccount",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          // `userId` is the verified caller; nothing in the request names whose account goes.
          const { deleteAccount } = await import("@/lib/account.server");
          await deleteAccount(supabase, userId);
          return { ok: true };
        },
      }),
    ),
  },
});
