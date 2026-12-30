import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef } from "react";

import { listMinisters, type ListMinistersOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type Minister = ListMinistersOutput["people"][number];

// People offering their service, shared by the home page's row and a person's own page.
let cache: Minister[] | undefined;
let cacheFor = "";
let failed = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

export function useMinisters() {
  const { session, loading } = useSession();
  // Names and pictures are for signed-in members, so a list read as a visitor is never reused.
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
      const { people } = await listMinisters();
      if (ticket !== latest.current) return;
      cache = people;
      cacheFor = who;
      failed = false;
    } catch {
      if (ticket !== latest.current) return;
      failed = true;
    }
    tell();
  }, [loading, who]);

  // Read again whenever the page comes back into view: someone may have posted or been blocked meanwhile.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const people = cacheFor === who ? cache : undefined;
  return {
    people,
    status: people ? ("ready" as const) : failed ? ("failed" as const) : ("loading" as const),
    reload,
  };
}

/** What to call a person whose name the caller may not see. */
export const ministerName = (person: Minister) => person.name ?? "A neighbor";
