import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { HeartSummary, NewAgreement, NewHearts } from "@/lib/api-schemas/app-agreements";
import { MinisterRef } from "@/lib/api-schemas/app-people";
import { apiError, apiGet, apiHandlers, apiPost, apiPut } from "@/lib/api-route";

/** Turns a refused step into the answer the phone shows. */
async function asking<T>(work: () => Promise<T>): Promise<T> {
  const { ConversationError } = await import("@/lib/conversations.server");
  try {
    return await work();
  } catch (error) {
    if (error instanceof ConversationError) throw apiError(error.status, error.message);
    throw error;
  }
}

export const Route = createFileRoute("/api/public/app-agreements")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getHearts",
        summary: "A person's hearts, named by one of their ministry posts: the average and count, and the notes for signed-in members.",
        public: true,
        input: MinisterRef,
        output: HeartSummary,
        handler: async ({ input, supabase, userId }) => {
          const { ministerOwner } = await import("@/lib/people.server");
          const ownerId = await ministerOwner(supabase, input.id);
          if (!ownerId) throw apiError(404, "This person isn't offering anything right now.");
          const { blockedBy } = await import("@/lib/blocks.server");
          if ((await blockedBy(supabase, userId)).includes(ownerId))
            throw apiError(404, "This person isn't offering anything right now.");
          const { heartsOf } = await import("@/lib/agreements.server");
          return heartsOf(supabase, userId, ownerId);
        },
      }),
      apiPost({
        name: "agreeInConversation",
        summary: "The poster agrees to give their free item to, or to serve, the other person in a conversation; only that person may then leave hearts.",
        input: NewAgreement,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { agreeIn } = await import("@/lib/agreements.server");
          await asking(() => agreeIn(supabase, userId, input.conversationId));
          return { ok: true };
        },
      }),
      apiPut({
        name: "leaveHearts",
        summary: "The person the poster agreed with leaves 1 to 5 hearts and an optional note, once.",
        input: NewHearts,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { leaveHearts } = await import("@/lib/agreements.server");
          await asking(() => leaveHearts(supabase, userId, input.conversationId, input.hearts, input.note));
          return { ok: true };
        },
      }),
    ),
  },
});
