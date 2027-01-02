import { useCallback, useEffect, useReducer } from "react";

import { getHomeChurch, setHomeChurch, type GetHomeChurchOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type HomeChurch = NonNullable<GetHomeChurchOutput["church"]>;

// The member's home church, shared by the header's home button, the menu and the chooser.
let cached: HomeChurch | null | undefined;
let cachedFor: string | undefined;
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
      tell();
    } catch {
      // The button still opens the chooser, which reads again.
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

  /** Shows the choice at once and puts the old one back when the server refuses. */
  const choose = useCallback(
    async (church: HomeChurch | null): Promise<boolean> => {
      if (!uid) return false;
      const before = cached;
      cached = church;
      cachedFor = uid;
      tell();
      try {
        const saved = await setHomeChurch({ churchId: church?.id ?? null });
        cached = saved.church;
        tell();
        return true;
      } catch {
        cached = before;
        tell();
        return false;
      }
    },
    [uid],
  );

  return {
    signedIn: Boolean(uid),
    church: uid && cachedFor === uid ? cached : undefined,
    reload,
    choose,
  };
}
