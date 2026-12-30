import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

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

type Near = { zip: string; items: FreeListing[] | undefined; failed: boolean };

/** The community free board; with `zip`, only that area, kept apart from the shared list. */
export function useFreeItems(zip = "") {
  const [near, setNear] = useState<Near>({ zip: "", items: undefined, failed: false });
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
      const { items } = await listFreeItems(zip ? { zip } : {});
      if (ticket !== latest.current) return;
      if (zip) {
        setNear({ zip, items, failed: false });
        return;
      }
      cache = items;
      cacheFor = who;
      failed = false;
    } catch {
      if (ticket !== latest.current) return;
      if (zip) {
        setNear({ zip, items: undefined, failed: true });
        return;
      }
      failed = true;
    }
    tell();
  }, [loading, who, zip]);

  // Read again whenever the page comes back into view: an item may have been posted or taken meanwhile.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const mine = near.zip === zip ? near : undefined;
  const items = zip ? mine?.items : cacheFor === who ? cache : undefined;
  const broke = zip ? Boolean(mine?.failed) : failed;
  return {
    items,
    status: items ? ("ready" as const) : broke ? ("failed" as const) : ("loading" as const),
    reload,
  };
}
