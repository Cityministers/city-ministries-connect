import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef } from "react";

import { listFreeItems, type ListFreeItemsOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type FreeListing = ListFreeItemsOutput["items"][number];

// The newest free items, shared by the home page's shelf and an item's own page.
let cache: FreeListing[] | undefined;
let cacheFor = "";
let failed = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/** Takes an item off every screen at once, before the server answers. */
export function dropFree(id: string): void {
  if (!cache) return;
  cache = cache.filter((item) => item.id !== id);
  tell();
}

export function useFreeItems() {
  const { session, loading } = useSession();
  const who = session?.user.id ?? "visitor";
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const latest = useRef(0);

  useEffect(() => {
    listeners.add(redraw);
    return () => {
      listeners.delete(redraw);
    };
  }, []);

  const reload = useCallback(async () => {
    if (loading) return;
    const ticket = ++latest.current;
    try {
      const { items } = await listFreeItems();
      if (ticket !== latest.current) return;
      cache = items;
      cacheFor = who;
      failed = false;
    } catch {
      if (ticket !== latest.current) return;
      failed = true;
    }
    tell();
  }, [loading, who]);

  // Read again whenever the page comes back into view: an item may have been posted or taken meanwhile.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const items = cacheFor === who ? cache : undefined;
  return {
    items,
    status: items ? ("ready" as const) : failed ? ("failed" as const) : ("loading" as const),
    reload,
  };
}
