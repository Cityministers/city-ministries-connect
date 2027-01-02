import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ShotContact } from "@/lib/api-schemas/app-shots";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-shot-contact")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "contactShotPoster",
        input: ShotContact,
        output: z.object({ conversationId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { ConversationError, startConversationWithShotPoster } =
            await import("@/lib/conversations.server");
          try {
            return {
              conversationId: await startConversationWithShotPoster(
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
