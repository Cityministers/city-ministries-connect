import { useCallback, useEffect, useReducer, useState } from "react";

import { listBlockedMembers, unblockMember, type ListBlockedMembersOutput } from "@/lib/api.gen";
import { refreshFeed } from "@/lib/feed";

export type Blocked = ListBlockedMembersOutput["members"][number];

let cache: Blocked[] | undefined;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/** Forget the list: on sign-out, and after a new block, so it is read again. */
export function clearBlocked(): void {
  cache = undefined;
  tell();
}

/** Every list of posts reads again, with or without a member's posts. */
export function refreshPosts(): void {
  for (const kind of ["ministries", "needs", "prayers"] as const) refreshFeed(kind);
}

/** The members the signed-in member has blocked, newest first. */
export function useBlocked() {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      cache = (await listBlockedMembers()).members;
      tell();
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

  /** Takes the member off the list at once, then tells the server; false when that failed. */
  const unblock = useCallback(
    async (member: Blocked): Promise<boolean> => {
      cache = cache?.filter((m) => m.id !== member.id);
      tell();
      try {
        await unblockMember({ id: member.id });
        refreshPosts();
        return true;
      } catch {
        await load();
        return false;
      }
    },
    [load],
  );

  return {
    members: cache,
    status: cache ? "ready" : failed ? "failed" : "loading",
    reload: load,
    unblock,
  } as const;
}
