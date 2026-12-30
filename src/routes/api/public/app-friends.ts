import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import {
  FriendAnswer,
  FriendList,
  friendMove,
  friendState,
  SetFriend,
  Ties,
} from "@/lib/api-schemas/app-people";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-friends")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFriends",
        output: FriendList,
        handler: async ({ supabase, userId }) => {
          // Row-level security returns only ties the caller is part of.
          const { data, error } = await supabase
            .from("friend_requests")
            .select("id, requester_id, recipient_id, status")
            .order("updated_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(500);
          if (error) throw error;
          const otherOf = (row: (typeof data)[number]) =>
            row.requester_id === userId ? row.recipient_id : row.requester_id;
          const ids = [...new Set(data.map(otherOf))];
          const { data: profiles } = ids.length
            ? await supabase.from("profiles").select("id, display_name").in("id", ids)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
          const entry = (row: (typeof data)[number]) => ({
            id: row.id,
            name: nameById.get(otherOf(row))?.trim() || "A neighbor",
          });
          return {
            requests: data
              .filter((r) => r.status === "pending" && r.recipient_id === userId)
              .map(entry),
            friends: data.filter((r) => r.status === "accepted").map(entry),
            sent: data
              .filter((r) => r.status === "pending" && r.requester_id === userId)
              .map(entry),
          };
        },
      }),
      apiPost({
        name: "answerFriendRequest",
        input: FriendAnswer,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.accept) {
            const { acceptFriendRequest } = await import("@/lib/friends.server");
            if (!(await acceptFriendRequest(userId, input.id))) {
              throw apiError(404, "This request is no longer waiting.");
            }
            return { ok: true };
          }
          const { error } = await supabase
            .from("friend_requests")
            .delete()
            .eq("id", input.id)
            .eq("recipient_id", userId)
            .eq("status", "pending");
          if (error) throw error;
          return { ok: true };
        },
      }),
      apiDelete({
        name: "removeFriend",
        // Unfriends, or takes back a request the caller sent.
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          // Row-level security lets a member end only a tie they are part of.
          const { error } = await supabase.from("friend_requests").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
      apiPatch({
        name: "setFriend",
        input: SetFriend,
        output: Ties,
        handler: async ({ input, supabase, userId }) => {
          const { ministerOwner, tiesFor, friendTie, FRIENDS_LINK } =
            await import("@/lib/people.server");
          const ownerId = await ministerOwner(supabase, input.id);
          if (!ownerId) throw apiError(404, "This person isn't offering anything right now.");
          if (ownerId === userId) throw apiError(400, "This is your own page.");
          const tie = await friendTie(supabase, userId, ownerId);
          const move = friendMove(friendState(tie, userId), input.want);
          if (move === "end" && tie) {
            const { error } = await supabase.from("friend_requests").delete().eq("id", tie.id);
            if (error) throw error;
          }
          if (move === "ask" || move === "accept") {
            const { blockedBetween } = await import("@/lib/blocks.server");
            if (await blockedBetween(userId, ownerId))
              throw apiError(403, "You can't do that with this member.");
            const { notifyUser, displayNameOf } = await import("@/lib/social.server");
            if (move === "ask") {
              // Members cannot add this themselves: the block check above has to come first.
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { error } = await supabaseAdmin
                .from("friend_requests")
                .insert({ requester_id: userId, recipient_id: ownerId });
              // Both asked at the same moment: the tie that exists stands.
              if (error && error.code !== "23505") throw error;
              if (!error) {
                await notifyUser({
                  userId: ownerId,
                  actorId: userId,
                  kind: "friend",
                  title: `${await displayNameOf(userId)} wants to be your friend`,
                  link: FRIENDS_LINK,
                });
              }
            } else if (tie) {
              const { acceptFriendRequest } = await import("@/lib/friends.server");
              await acceptFriendRequest(userId, tie.id);
            }
          }
          return tiesFor(supabase, userId, ownerId);
        },
      }),
    ),
  },
});
