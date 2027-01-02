import { useEffect, useRef, useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { setPrayerPraying } from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import { useSession } from "@/lib/supabase-auth";

type Praying = { praying: number; prayed: boolean };

// The newest answer per prayer, so its card in the list and its page always show the same count.
const latest = new Map<string, Praying>();
const watchers = new Set<(id: string) => void>();

function keep(id: string, next: Praying) {
  latest.set(id, next);
  for (const watcher of watchers) watcher(id);
}

/** "Praying" on a prayer: shown at once, then settled with the server's count. */
export function usePraying(prayer: { id: string; praying: number; prayed: boolean }) {
  const { session } = useSession();
  const toast = useToast();
  const [state, setState] = useState<Praying>(
    () => latest.get(prayer.id) ?? { praying: prayer.praying, prayed: prayer.prayed },
  );
  const ticket = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // A fresh read of the list replaces what was kept here.
  useEffect(() => {
    latest.delete(prayer.id);
    setState({ praying: prayer.praying, prayed: prayer.prayed });
  }, [prayer.id, prayer.praying, prayer.prayed]);

  useEffect(() => {
    const watcher = (id: string) => {
      const next = latest.get(id);
      if (id === prayer.id && next) setState(next);
    };
    watchers.add(watcher);
    return () => {
      watchers.delete(watcher);
    };
  }, [prayer.id]);

  function toggle() {
    if (!session) return goSignIn(`/post/prayers/${prayer.id}`);
    const before = state;
    const on = !before.prayed;
    keep(prayer.id, { prayed: on, praying: Math.max(0, before.praying + (on ? 1 : -1)) });
    const mine = ++ticket.current;
    // One after another: a quick on-then-off must not reach the server out of order.
    const sent = queue.current.then(() => setPrayerPraying({ id: prayer.id, on }));
    queue.current = sent.catch(() => undefined);
    sent
      .then((answer) => {
        if (mine === ticket.current) keep(prayer.id, answer);
      })
      .catch(() => {
        if (mine === ticket.current) keep(prayer.id, before);
        toast.show({ message: "That didn't go through. Check your connection and try again." });
      });
  }
  return { ...state, toggle };
}

/** The first words of a message about a prayer, as on the website. */
export const PRAYER_NOTE = "I'm praying for you.";

/** Opens the message box for a prayer's poster, with the note already started. */
export function prayerMessagePath(id: string) {
  return { pathname: "/contact/[id]" as const, params: { id, kind: "prayer" } };
}
