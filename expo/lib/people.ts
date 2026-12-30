import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { getMinisterTies, type GetMinisterTiesOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type Ties = GetMinisterTiesOutput;

/**
 * What the member has done on a person's page (Amen, follow, friend) and the person's Amen count.
 * `act` shows the result of a tap at once and puts the old state back when the server refuses.
 */
export function useTies(id: string | undefined) {
  const { session, loading } = useSession();
  const who = session?.user.id ?? "visitor";
  const [state, setState] = useState<{ ties: Ties; who: string; id: string }>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (loading || !id) return;
    const ticket = ++latest.current;
    try {
      const ties = await getMinisterTies({ id });
      if (ticket !== latest.current) return;
      setState({ ties, who, id });
      setFailed(false);
    } catch {
      if (ticket === latest.current) setFailed(true);
    }
  }, [loading, id, who]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const ties = state && state.who === who && state.id === id ? state.ties : undefined;

  const act = useCallback(
    async (next: Partial<Ties>, send: () => Promise<Ties>): Promise<boolean> => {
      if (!ties || !id) return false;
      const ticket = ++latest.current;
      setState({ ties: { ...ties, ...next }, who, id });
      try {
        const answer = await send();
        if (ticket === latest.current) setState({ ties: answer, who, id });
        return true;
      } catch {
        if (ticket === latest.current) setState({ ties, who, id });
        return false;
      }
    },
    [ties, id, who],
  );

  return { ties, failed: failed && !ties, signedIn: Boolean(session), reload, act };
}
