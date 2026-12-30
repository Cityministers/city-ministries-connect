import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer } from "react";

import {
  listNotifications,
  markNotificationsRead,
  type ListNotificationsOutput,
} from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type Notice = ListNotificationsOutput["notifications"][number];

// The member's bell list, shared by the home page's bell and the notifications page.
let cache: ListNotificationsOutput | undefined;
let cacheFor: string | undefined;
let failed = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

export function useNotices() {
  const { session } = useSession();
  const uid = session?.user.id;
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    listeners.add(redraw);
    return () => {
      listeners.delete(redraw);
    };
  }, []);

  const reload = useCallback(async () => {
    if (!uid) return;
    try {
      const data = await listNotifications();
      cache = data;
      cacheFor = uid;
      failed = false;
    } catch {
      failed = true;
    }
    tell();
  }, [uid]);

  // Checked again each time the page comes back into view; there is no live feed for it.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const data = uid && cacheFor === uid ? cache : undefined;

  /** Shows everything as read at once, then tells the server. */
  const markRead = useCallback(async () => {
    if (!cache || cache.unread === 0) return;
    cache = { unread: 0, notifications: cache.notifications.map((n) => ({ ...n, read: true })) };
    tell();
    try {
      await markNotificationsRead();
    } catch {
      await reload();
    }
  }, [reload]);

  return {
    notices: data?.notifications,
    unread: data?.unread ?? 0,
    failed: Boolean(uid) && !data && failed,
    reload,
    markRead,
  };
}
