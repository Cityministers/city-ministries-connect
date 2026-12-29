import { useCallback, useEffect, useState } from "react";

import {
  listChurches,
  listMinistries,
  listNeeds,
  listPrayers,
  type ListChurchesOutput,
} from "@/lib/api.gen";
import type { Kind, Post } from "@/lib/kinds";

export type Church = ListChurchesOutput["churches"][number];
type Loaded = { posts: Post[]; churches: Church[] };

// The last answer per kind, so a detail screen opens at once and a tab is never blank on return.
const cache: Partial<Record<Kind, Loaded>> = {};

async function load(kind: Kind): Promise<Loaded> {
  if (kind === "churches") return { posts: [], churches: (await listChurches()).churches };
  const answer =
    kind === "ministries" ? await listMinistries() : kind === "needs" ? await listNeeds() : await listPrayers();
  return { posts: answer.posts, churches: [] };
}

export type FeedState = { status: "loading" | "ready" | "failed"; data: Loaded | undefined; refreshing: boolean };

export function useFeed(kind: Kind) {
  const [state, setState] = useState<FeedState>(() => ({
    status: cache[kind] ? "ready" : "loading",
    data: cache[kind],
    refreshing: false,
  }));

  const run = useCallback(
    async (pulled: boolean) => {
      setState((s) => ({ ...s, status: s.data ? "ready" : "loading", refreshing: pulled }));
      try {
        const data = await load(kind);
        cache[kind] = data;
        setState({ status: "ready", data, refreshing: false });
      } catch {
        setState((s) => ({ status: s.data ? "ready" : "failed", data: s.data, refreshing: false }));
      }
    },
    [kind],
  );

  useEffect(() => {
    void run(false);
  }, [run]);

  return { ...state, retry: () => void run(false), refresh: () => void run(true) };
}

export function findPost(kind: Kind, id: string): Post | undefined {
  return cache[kind]?.posts.find((p) => p.id === id);
}

export function findChurch(id: string): Church | undefined {
  return cache.churches?.churches.find((c) => c.id === id);
}
