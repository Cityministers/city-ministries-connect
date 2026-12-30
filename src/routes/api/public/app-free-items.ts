import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { NewFreeItem } from "@/lib/api-schemas/app-church";
import { apiDelete, apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-free-items")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "offerFreeItem",
        summary: "The church or one of its accepted members offers something at no cost.",
        input: NewFreeItem,
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("church_free_items")
            .insert({
              church_id: input.churchId,
              owner_id: userId,
              title: input.title,
              description: input.description,
            })
            .select("id")
            .single();
          // The database lets only the church and its accepted members add to the Free section.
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
