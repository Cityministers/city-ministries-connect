import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { ApiError, getChurch, type GetChurchOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type ChurchProfile = GetChurchOutput;
export type BoardPost = ChurchProfile["board"]["posts"][number];
export type FreeItem = ChurchProfile["free"]["items"][number];

// The last answer per church and member, so the page opens at once on the way back.
const cache = new Map<string, ChurchProfile>();
const listeners = new Set<() => void>();
const keyOf = (id: string, uid: string | undefined) => `${uid ?? "visitor"}:${id}`;

/** Change what the page shows right away, before or after the server answers. */
export function patchChurch(
  id: string,
  uid: string | undefined,
  change: (profile: ChurchProfile) => ChurchProfile,
): void {
  const key = keyOf(id, uid);
  const now = cache.get(key);
  if (!now) return;
  cache.set(key, change(now));
  for (const listener of listeners) listener();
}

/** One church's page: its uploads, where you stand with it, its Ministry Board and Free section. */
export function useChurch(id: string) {
  const { session, loading } = useSession();
  const uid = session?.user.id;
  const key = keyOf(id, uid);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [problem, setProblem] = useState<"" | "missing" | "failed">("");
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
      const profile = await getChurch({ id });
      if (ticket !== latest.current) return;
      cache.set(key, profile);
      setProblem("");
      for (const listener of listeners) listener();
    } catch (failure) {
      if (ticket !== latest.current) return;
      setProblem(failure instanceof ApiError && failure.status === 404 ? "missing" : "failed");
    }
  }, [id, key, loading]);

  // Read again whenever the page comes back into view: a request may have been answered meanwhile.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { profile: cache.get(key), problem, reload, uid, signedIn: Boolean(uid) };
}
