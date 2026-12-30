import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { listFreeItems, type ListFreeItemsOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type FreeListing = ListFreeItemsOutput["items"][number];

// The newest free items, shared by the home page's shelf and an item's own page.
let cache: FreeListing[] | undefined;
let cacheFor = "";
let failed = false;
const dropped = new Set<string>();
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/** Takes an item off every screen at once, before the server answers. */
export function dropFree(id: string): void {
  dropped.add(id);
  cache = cache?.filter((item) => item.id !== id);
  tell();
}

type Near = { zip: string; items: FreeListing[] | undefined; failed: boolean };

/** The community free board; with `zip`, only that area, kept apart from the shared list. */
export function useFreeItems(zip = "", id = "") {
  const [near, setNear] = useState<Near>({ zip: "", items: undefined, failed: false });
  const { session, loading } = useSession();
  const who = session?.user.id ?? "visitor";
  const key = id ? `${who}:id:${id}` : zip ? `${who}:zip:${zip}` : "";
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
      const { items } = await listFreeItems(id ? { id } : zip ? { zip } : {});
      if (ticket !== latest.current) return;
      for (const item of items) dropped.delete(item.id);
      if (key) {
        setNear({ zip: key, items, failed: false });
        return;
      }
      cache = items;
      cacheFor = who;
      failed = false;
    } catch {
      if (ticket !== latest.current) return;
      if (key) {
        setNear({ zip: key, items: undefined, failed: true });
        return;
      }
      failed = true;
    }
    tell();
  }, [loading, who, zip, id, key]);

  // Read again whenever the page comes back into view: an item may have been posted or taken meanwhile.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const mine = near.zip === key ? near : undefined;
  const items = key ? mine?.items : cacheFor === who ? cache : undefined;
  const broke = key ? Boolean(mine?.failed) : failed;
  return {
    items: items?.filter((item) => !dropped.has(item.id)),
    status: items ? ("ready" as const) : broke ? ("failed" as const) : ("loading" as const),
    reload,
  };
}
