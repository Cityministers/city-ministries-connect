import { useCallback, useEffect, useRef, useState } from "react";

import {
  listChurches,
  listMinistries,
  listNeeds,
  listPrayers,
  type ListChurchesInput,
  type ListChurchesOutput,
} from "@/lib/api.gen";
import { supabase } from "@/integrations/supabase/client";
import type { Kind, Post } from "@/lib/kinds";

export type Church = ListChurchesOutput["churches"][number];
type Loaded = { posts: Post[]; churches: Church[] };

// The last answer per kind, so a detail screen opens at once and a tab is never blank on return.
const cache: Partial<Record<Kind, Loaded>> = {};

/** What a search looks in: everything, or only the postal code, the city, the name or the church. */
export type SearchBy = NonNullable<ListChurchesInput["by"]>;
export type Search = { q: string; by: SearchBy };

async function load(kind: Kind, search: Search | undefined): Promise<Loaded> {
  const input = search ?? {};
  if (kind === "churches") return { posts: [], churches: (await listChurches(input)).churches };
  const answer =
    kind === "ministries"
      ? await listMinistries()
      : kind === "needs"
        ? await listNeeds(input)
        : await listPrayers(input);
  return { posts: answer.posts, churches: [] };
}

// Screens showing a kind listen here, so a new post appears in every list and on the map at once.
const watchers = new Set<(kind: Kind) => void>();

/** Call after posting, editing or deleting: every list of that kind reads again. */
export function refreshFeed(kind: Kind): void {
  delete cache[kind];
  for (const watcher of watchers) watcher(kind);
}

// Lists differ per member (a blocked member's posts are left out), so a change of member reads them all again.
let member: string | null | undefined;
supabase.auth.onAuthStateChange((_event, session) => {
  const next = session?.user.id ?? null;
  const changed = member !== undefined && member !== next;
  member = next;
  // Later, never inside the callback: reading the session from within it can deadlock.
  if (changed)
    setTimeout(() => (["ministries", "needs", "prayers"] as const).forEach(refreshFeed), 0);
});

export type FeedState = {
  status: "loading" | "ready" | "failed";
  data: Loaded | undefined;
  refreshing: boolean;
};

function count(data: Loaded | undefined): number {
  return data ? data.posts.length + data.churches.length : 0;
}

/** One kind of thing, newest first. With `search`, only what matches it; the search runs on the server. */
export function useFeed(kind: Kind, search?: Search) {
  const q = search?.q ?? "";
  const by = search?.by ?? "any";
  // Only the newest request may fill the list: an older, slower answer must not replace a newer search.
  const latest = useRef(0);
  const [state, setState] = useState<FeedState>(() => ({
    status: cache[kind] ? "ready" : "loading",
    data: cache[kind],
    refreshing: false,
  }));

  const run = useCallback(
    async (pulled: boolean) => {
      const ticket = ++latest.current;
      setState((s) => {
        // Clearing a search shows the whole list at once; a new search keeps the rows on screen until its answer.
        const data = q ? s.data : (cache[kind] ?? s.data);
        return { status: count(data) > 0 ? "ready" : "loading", data, refreshing: pulled };
      });
      try {
        const data = await load(kind, q ? { q, by } : undefined);
        if (ticket !== latest.current) return;
        if (!q) cache[kind] = data;
        setState({ status: "ready", data, refreshing: false });
      } catch {
        if (ticket !== latest.current) return;
        setState((s) => ({
          status: count(s.data) > 0 ? "ready" : "failed",
          data: s.data,
          refreshing: false,
        }));
      }
    },
    [kind, q, by],
  );

  useEffect(() => {
    void run(false);
  }, [run]);

  useEffect(() => {
    const watcher = (changed: Kind) => {
      if (changed === kind) void run(false);
    };
    watchers.add(watcher);
    return () => {
      watchers.delete(watcher);
    };
  }, [kind, run]);

  return { ...state, retry: () => void run(false), refresh: () => void run(true) };
}

export function findPost(kind: Kind, id: string): Post | undefined {
  return cache[kind]?.posts.find((p) => p.id === id);
}

export function findChurch(id: string): Church | undefined {
  return cache.churches?.churches.find((c) => c.id === id);
}
