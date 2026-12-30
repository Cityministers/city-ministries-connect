import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { MESSAGE_TOPICS, NewTeamMessage } from "@/lib/api-schemas/app-posting";
import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-team-messages")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "sendTeamMessage",
        input: NewTeamMessage,
        output: z.object({ trackingCode: z.string() }),
        handler: async ({ input, userId, getUser }) => {
          // Signed-in members only, and it goes to the review team's list: nothing in the request names a recipient.
          const user = await getUser();
          const { fileReport } = await import("@/lib/report.server");
          const trackingCode = await fileReport({
            reporterId: userId,
            reporterEmail: user?.email ?? "",
            reason: MESSAGE_TOPICS[input.topic],
            details: input.message,
            targetType: "other",
            targetId: null,
            hide: null,
          });
          return { trackingCode };
        },
      }),
    ),
  },
});
