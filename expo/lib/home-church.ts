import { useCallback, useEffect, useReducer } from "react";

import { getHomeChurch, setHomeChurch, type GetHomeChurchOutput } from "@/lib/api.gen";
import { serverWords } from "@/lib/api-words";
import { useSession } from "@/lib/supabase-auth";

export type HomeChurch = NonNullable<GetHomeChurchOutput["church"]>;

// The member's home church, shared by the header's home button, the menu and the chooser.
let cached: HomeChurch | null | undefined;
let cachedFor: string | undefined;
let failed = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/** The church the member chose as their own; `undefined` while it is being read. */
export function useHomeChurch() {
  const { session, loading } = useSession();
  const uid = session?.user.id;
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  const reload = useCallback(async () => {
    if (!uid) return;
    try {
      const { church } = await getHomeChurch();
      cached = church;
      cachedFor = uid;
      failed = false;
      tell();
    } catch {
      // The chooser says so and offers to read again.
      failed = true;
      tell();
    }
  }, [uid]);

  useEffect(() => {
    listeners.add(redraw);
    return () => {
      listeners.delete(redraw);
    };
  }, []);
  useEffect(() => {
    if (!loading && uid && cachedFor !== uid) void reload();
  }, [loading, uid, reload]);

  /**
   * Shows the choice at once and puts the old one back when the server refuses. Answers "" when saved,
   * otherwise the sentence to show.
   */
  const choose = useCallback(
    async (church: HomeChurch | null): Promise<string> => {
      const sorry = "That didn't save. Check your connection and try again.";
      if (!uid) return sorry;
      const before = cached;
      cached = church;
      cachedFor = uid;
      tell();
      try {
        const saved = await setHomeChurch({ churchId: church?.id ?? null });
        cached = saved.church;
        failed = false;
        tell();
        return "";
      } catch (problem) {
        cached = before;
        tell();
        return serverWords(problem) || sorry;
      }
    },
    [uid],
  );

  return {
    signedIn: Boolean(uid),
    church: uid && cachedFor === uid ? cached : undefined,
    /** The last read did not come back, so the member's church is unknown. */
    failed: Boolean(uid) && cachedFor !== uid && failed,
    reload,
    choose,
  };
}
