import { useEffect, useRef, useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { setEventAmen } from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import type { EventItem } from "@/lib/events";
import { useSession } from "@/lib/supabase-auth";

/**
 * An event's Amen: the tap shows at once and goes back when the server refuses. A sample keeps
 * its Amen on the screen only.
 */
export function useEventAmen(event: EventItem) {
  const { session } = useSession();
  const toast = useToast();
  const [state, setState] = useState({ amens: event.amens, amened: event.amened });
  const latest = useRef(0);
  useEffect(() => {
    latest.current++;
    setState({ amens: event.amens, amened: event.amened });
  }, [event.id, event.amens, event.amened]);

  function toggle() {
    if (!event.sample && !session) return goSignIn(`/events/${event.id}`);
    const before = state;
    const on = !before.amened;
    setState({ amened: on, amens: Math.max(0, before.amens + (on ? 1 : -1)) });
    if (event.sample) return;
    const ticket = ++latest.current;
    setEventAmen({ id: event.id, on })
      .then((answer) => {
        if (ticket === latest.current) setState(answer);
      })
      .catch(() => {
        if (ticket === latest.current) setState(before);
        toast.show({ message: "That didn't go through. Check your connection and try again." });
      });
  }
  return { ...state, toggle };
}
