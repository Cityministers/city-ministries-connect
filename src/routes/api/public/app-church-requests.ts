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
          const { churchStaff, joinRequests } = await import("@/lib/church-board.server");
          if (!(await churchStaff(supabase, userId, input.churchId)))
            throw apiError(403, "Only the church can see its requests.");
          return { requests: await joinRequests(supabase, input.churchId) };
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
