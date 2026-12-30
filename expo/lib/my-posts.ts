import { useCallback, useEffect, useReducer, useState } from "react";

import { listMyPosts, type ListMyPostsOutput } from "@/lib/api.gen";

export type MyPost = ListMyPostsOutput["posts"][number];

let cache: MyPost[] | undefined;
const listeners = new Set<() => void>();

/** Forget the list: on sign-out, so the next member never sees it. */
export function clearMyPosts(): void {
  cache = undefined;
  for (const listener of listeners) listener();
}

export function findMyPost(kind: string, id: string): MyPost | undefined {
  return cache?.find((post) => post.kind === kind && post.id === id);
}

/** The signed-in member's own posts, newest first. */
export function useMyPosts() {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      cache = (await listMyPosts()).posts;
      for (const listener of listeners) listener();
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    listeners.add(redraw);
    void load();
    return () => {
      listeners.delete(redraw);
    };
  }, [load]);

  /** Drops a post from the list at once; the server call follows. */
  const remove = (post: MyPost) => {
    cache = cache?.filter((p) => !(p.kind === post.kind && p.id === post.id));
    for (const listener of listeners) listener();
  };

  return {
    posts: cache,
    status: cache ? "ready" : failed ? "failed" : "loading",
    reload: load,
    remove,
  } as const;
}
