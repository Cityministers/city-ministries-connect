import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ChurchRef, JoinDecision, JoinRequest } from "@/lib/api-schemas/app-church";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-church-requests")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listJoinRequests",
        summary: "The people waiting for a church's answer; only the church itself may read them.",
        input: ChurchRef,
        output: z.object({ requests: z.array(JoinRequest) }),
        handler: async ({ input, supabase, userId }) => {
          const { data: church } = await supabase
            .from("churches")
            .select("owner_id")
            .eq("id", input.churchId)
            .maybeSingle();
          if (!church || church.owner_id !== userId) throw apiError(403, "Only the church can see its requests.");
          const { data, error } = await supabase
            .from("church_members")
            .select("id, user_id, created_at")
            .eq("church_id", input.churchId)
            .eq("status", "pending")
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          const ids = data.map((row) => row.user_id);
          const { data: profiles } = ids.length
            ? await supabase.from("profiles").select("id, display_name").in("id", ids)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          return {
            requests: data.map((row) => ({
              id: row.id,
              name: nameById.get(row.user_id)?.trim() || "A neighbor",
              askedAt: new Date(row.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "decideJoinRequest",
        input: JoinDecision,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { decideJoinRequest } = await import("@/lib/church-profile.server");
          const result = await decideJoinRequest(supabase, userId, {
            churchId: input.churchId,
            requestId: input.requestId,
            approve: input.decision === "approve",
          });
          if (result === "not-owner") throw apiError(403, "Only the church can answer its requests.");
          if (result === "gone") throw apiError(404, "That request is no longer there.");
          return { ok: true };
        },
      }),
    ),
  },
});
