import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { QuickAsk } from "@/lib/api-schemas/app-people";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-quick-ask")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "askIfAvailable",
        summary: "Sends the one-tap question \"Are you available?\" about a ministry or a need; asking twice in a row sends nothing new.",
        input: QuickAsk,
        output: z.object({ conversationId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { askIfAvailable, ConversationError } = await import("@/lib/conversations.server");
          try {
            return { conversationId: await askIfAvailable(supabase, userId, input.kind, input.id) };
          } catch (error) {
            if (error instanceof ConversationError) throw apiError(error.status, error.message);
            throw error;
          }
        },
      }),
    ),
  },
});
