import { useCallback, useEffect, useReducer, useState } from "react";

import { getMe, type GetMeOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type Me = GetMeOutput;

// The signed-in member's details, shared by every screen so each one does not ask again.
let cached: Me | undefined;
let cachedFor: string | undefined;
const listeners = new Set<() => void>();

/** Who is signed in, if anyone. Browsing never needs this; posting and the account page do. */
export function useMe() {
  const { session, loading } = useSession();
  const uid = session?.user.id;
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    if (!uid) return;
    setFailed(false);
    try {
      const me = await getMe();
      cached = me;
      cachedFor = uid;
      for (const listener of listeners) listener();
    } catch {
      setFailed(true);
    }
  }, [uid]);

  useEffect(() => {
    listeners.add(redraw);
    return () => {
      listeners.delete(redraw);
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!uid) {
      cached = undefined;
      cachedFor = undefined;
      return;
    }
    if (cachedFor !== uid) void reload();
  }, [uid, loading, reload]);

  const me = uid && cachedFor === uid ? cached : undefined;
  return {
    signedIn: Boolean(uid),
    loading: loading || (Boolean(uid) && !me && !failed),
    me,
    failed,
    reload,
  };
}

/** Shows the member's new profile picture (or none) on every screen at once, without asking again. */
export function showMyPhoto(photoUrl: string | null) {
  if (!cached) return;
  cached = { ...cached, photoUrl };
  for (const listener of listeners) listener();
}
