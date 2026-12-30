import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { EventContact } from "@/lib/api-schemas/app-events";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-event-contact")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "contactEventHost",
        input: EventContact,
        output: z.object({ conversationId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { ConversationError, startConversationWithHost } =
            await import("@/lib/conversations.server");
          try {
            return {
              conversationId: await startConversationWithHost(
                supabase,
                userId,
                input.id,
                input.body,
              ),
            };
          } catch (error) {
            if (error instanceof ConversationError) throw apiError(error.status, error.message);
            throw error;
          }
        },
      }),
    ),
  },
});
