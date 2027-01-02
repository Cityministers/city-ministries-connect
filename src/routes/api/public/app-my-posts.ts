import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { EditMyPost, hasPlace, MyPost, MyPostRef } from "@/lib/api-schemas/app-posting";
import { apiDelete, apiError, apiGet, apiHandlers, apiPut } from "@/lib/api-route";

const postKind = { ministry: "ministry", need: "need", prayer: "prayer" } as const;

export const Route = createFileRoute("/api/public/app-my-posts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyPosts",
        output: z.object({ posts: z.array(MyPost) }),
        handler: async ({ supabase, userId }) => {
          const [ministries, needs, prayers] = await Promise.all([
            supabase
              .from("user_ministries")
              .select("id, short_title, title, description, city, zip, status, icon_id, motivation_ref, motivation_text, updated_at")
              .eq("owner_id", userId)
              .order("updated_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(200),
            supabase
              .from("user_needs")
              .select("id, short_title, title, description, city, zip, status, updated_at")
              .eq("owner_id", userId)
              .order("updated_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(200),
            supabase
              .from("prayers")
              .select("id, short_title, body, city, zip, status, updated_at")
              .eq("owner_id", userId)
              .order("updated_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(200),
          ]);
          if (ministries.error) throw ministries.error;
          if (needs.error) throw needs.error;
          if (prayers.error) throw prayers.error;
          const rows = [
            ...ministries.data.map((row) => ({
              at: row.updated_at,
              post: {
                id: row.id,
                kind: postKind.ministry,
                title: row.short_title || row.title || "",
                body: row.description ?? "",
                city: row.city,
                zip: row.zip,
                status: row.status,
                wayId: row.icon_id ?? null,
                verseRef: row.motivation_ref ?? null,
                verseText: row.motivation_text ?? null,
              },
            })),
            ...needs.data.map((row) => ({
              at: row.updated_at,
              post: {
                id: row.id,
                kind: postKind.need,
                title: row.short_title || row.title || "",
                body: row.description ?? "",
                city: row.city,
                zip: row.zip,
                status: row.status,
                wayId: null,
                verseRef: null,
                verseText: null,
              },
            })),
            ...prayers.data.map((row) => ({
              at: row.updated_at,
              post: {
                id: row.id,
                kind: postKind.prayer,
                title: row.short_title ?? "",
                body: row.body ?? "",
                city: row.city,
                zip: row.zip,
                status: row.status,
                wayId: null,
                verseRef: null,
                verseText: null,
              },
            })),
          ];
          rows.sort((a, b) => b.at.localeCompare(a.at));
          return { posts: rows.map((row) => row.post) };
        },
      }),
      apiPut({
        name: "updateMyPost",
        input: EditMyPost,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.kind === "prayer") {
            // Only the words change: the place, church, name choice and approval stay as they are.
            const { data, error } = await supabase
              .from("prayers")
              .update({ short_title: input.title, body: input.description })
              .eq("id", input.id)
              .eq("owner_id", userId)
              .select("id");
            if (error) throw error;
            if (data.length === 0) throw apiError(404, "Post not found");
            return { ok: true };
          }
          if (!hasPlace(input.city, input.zip)) throw apiError(400, "Enter a city or postal code.");
          const { memberCountry, pinFor } = await import("@/lib/app-place.server");
          const pin = await pinFor(input.city, input.zip, await memberCountry(supabase, userId));
          const patch = {
            short_title: input.title,
            title: input.title,
            description: input.description,
            city: input.city,
            zip: input.zip,
            lat: pin?.lat ?? null,
            lng: pin?.lng ?? null,
          };
          // The owner check is in the query as well as in the access rules.
          const { data, error } =
            input.kind === "ministry"
              ? await supabase.from("user_ministries").update(patch).eq("id", input.id).eq("owner_id", userId).select("id")
              : await supabase.from("user_needs").update(patch).eq("id", input.id).eq("owner_id", userId).select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Post not found");
          return { ok: true };
        },
      }),
      apiDelete({
        name: "deleteMyPost",
        input: MyPostRef,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } =
            input.kind === "ministry"
              ? await supabase.from("user_ministries").delete().eq("id", input.id).eq("owner_id", userId).select("id")
              : input.kind === "need"
                ? await supabase.from("user_needs").delete().eq("id", input.id).eq("owner_id", userId).select("id")
                : await supabase.from("prayers").delete().eq("id", input.id).eq("owner_id", userId).select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Post not found");

          // Saves and reactions on a post that is gone, as the website clears them. Only after the owner's own delete succeeded.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await supabaseAdmin.from("favorites").delete().eq("post_type", input.kind).eq("post_id", input.id);
          await supabaseAdmin.from("post_reactions").delete().eq("post_type", input.kind).eq("post_id", input.id);
          return { ok: true };
        },
      }),
    ),
  },
});
