import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { NotificationList, opensFor } from "@/lib/api-schemas/app-notifications";
import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-notifications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        output: NotificationList,
        handler: async ({ supabase, userId }) => {
          // The newest fifty are the bell list; the unread count is taken over all of them.
          const [list, unread] = await Promise.all([
            supabase
              .from("notifications")
              .select("id, title, body, link, created_at, read_at")
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .limit(50),
            supabase
              .from("notifications")
              .select("id", { count: "exact", head: true })
              .eq("user_id", userId)
              .is("read_at", null),
          ]);
          if (list.error) throw list.error;
          if (unread.error) throw unread.error;
          return {
            unread: unread.count ?? 0,
            notifications: list.data.map((row) => ({
              id: row.id,
              title: row.title,
              body: row.body,
              createdAt: new Date(row.created_at).toISOString(),
              read: Boolean(row.read_at),
              opens: opensFor(row.link),
            })),
          };
        },
      }),
      apiPost({
        name: "markNotificationsRead",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase
            .from("notifications")
            .update({ read_at: new Date().toISOString() })
            .eq("user_id", userId)
            .is("read_at", null);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
