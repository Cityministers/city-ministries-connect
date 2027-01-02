import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { listFreeItems, setFreeAmen, type ListFreeItemsOutput } from "@/lib/api.gen";
import { goSignIn } from "@/lib/auth-flow";
import { useSession } from "@/lib/supabase-auth";
import { SHOW_SAMPLES } from "./samples";

export type FreeListing = ListFreeItemsOutput["items"][number];

/**
 * Sample free items for trying out the home page's Free row and item page. They live only in the
 * app, never in the database. Set SHOW_FREE_SAMPLES to false (or delete this block and
 * assets/free-samples) once real items fill the row.
 */
export const SHOW_FREE_SAMPLES = SHOW_SAMPLES;
export type SampleFreeItem = {
  id: string;
  title: string;
  description: string;
  giver: string;
  place: string;
  source: number;
  amens: number;
};
export const SAMPLE_FREE_COMMENTS = [
  { id: "sample-free-a", author: "Naomi P.", body: "Is this still available?" },
  { id: "sample-free-b", author: "Caleb W.", body: "What a blessing. Thank you for sharing!" },
];
export const SAMPLE_FREE_ITEMS: readonly SampleFreeItem[] = [
  {
    id: "sample-coat",
    title: "Warm winter coat (size L)",
    description:
      "Clean, gently worn insulated coat with a working zipper and hood. Ready for pickup.",
    giver: "Hannah M.",
    place: "Portland, OR 97205",
    source: require("../assets/free-samples/coat.jpg"),
    amens: 12,
  },
  {
    id: "sample-chair",
    title: "Solid wooden dining chair",
    description: "Sturdy oak chair with a few light scuffs. Great for a desk or kitchen table.",
    giver: "David K.",
    place: "Portland, OR 97209",
    source: require("../assets/free-samples/chair.jpg"),
    amens: 5,
  },
  {
    id: "sample-food",
    title: "Box of pantry staples",
    description: "Unopened pasta, rice, canned beans, and oats. Happy to drop off nearby.",
    giver: "Grace O.",
    place: "Portland, OR 97214",
    source: require("../assets/free-samples/food.jpg"),
    amens: 21,
  },
  {
    id: "sample-bike",
    title: "Child's bicycle (ages 5–8)",
    description: "Tires hold air and brakes work well. Our kids outgrew it this spring.",
    giver: "Marcus T.",
    place: "Portland, OR 97205",
    source: require("../assets/free-samples/bike.jpg"),
    amens: 9,
  },
  {
    id: "sample-books",
    title: "Family books and board games",
    description: "A stack of children's stories and two complete family board games.",
    giver: "Ruth S.",
    place: "Portland, OR 97212",
    source: require("../assets/free-samples/books.jpg"),
    amens: 4,
  },
  {
    id: "sample-lamp",
    title: "Bedside table lamp",
    description: "Warm soft-light lamp with a clean fabric shade and working bulb included.",
    giver: "Samuel R.",
    place: "Portland, OR 97204",
    source: require("../assets/free-samples/lamp.jpg"),
    amens: 7,
  },
];

export function sampleFreeItem(id: string | undefined): SampleFreeItem | undefined {
  if (!id || !SHOW_FREE_SAMPLES) return undefined;
  return SAMPLE_FREE_ITEMS.find((entry) => entry.id === id);
}

// The newest free items, shared by the home page's shelf and an item's own page.
let cache: FreeListing[] | undefined;
let cacheFor = "";
let failed = false;
const dropped = new Set<string>();
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/** Takes an item off every screen at once, before the server answers. */
export function dropFree(id: string): void {
  dropped.add(id);
  cache = cache?.filter((item) => item.id !== id);
  tell();
}

type Near = { zip: string; items: FreeListing[] | undefined; failed: boolean };

/** The community free board; with `zip`, only that area, kept apart from the shared list. */
export function useFreeItems(zip = "", id = "") {
  const [near, setNear] = useState<Near>({ zip: "", items: undefined, failed: false });
  const { session, loading } = useSession();
  const who = session?.user.id ?? "visitor";
  const key = id ? `${who}:id:${id}` : zip ? `${who}:zip:${zip}` : "";
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const latest = useRef(0);

  useEffect(() => {
    listeners.add(redraw);
    return () => {
      listeners.delete(redraw);
    };
  }, []);

  const reload = useCallback(async () => {
    if (loading || (id && sampleFreeItem(id))) return;
    const ticket = ++latest.current;
    try {
      const { items } = await listFreeItems(id ? { id } : zip ? { zip } : {});
      if (ticket !== latest.current) return;
      for (const item of items) dropped.delete(item.id);
      if (key) {
        setNear({ zip: key, items, failed: false });
        return;
      }
      cache = items;
      cacheFor = who;
      failed = false;
    } catch {
      if (ticket !== latest.current) return;
      if (key) {
        setNear({ zip: key, items: undefined, failed: true });
        return;
      }
      failed = true;
    }
    tell();
  }, [loading, who, zip, id, key]);

  // Read again whenever the page comes back into view: an item may have been posted or taken meanwhile.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const mine = near.zip === key ? near : undefined;
  const items = key ? mine?.items : cacheFor === who ? cache : undefined;
  const broke = key ? Boolean(mine?.failed) : failed;
  return {
    items: items?.filter((item) => !dropped.has(item.id)),
    status: items ? ("ready" as const) : broke ? ("failed" as const) : ("loading" as const),
    reload,
  };
}

/**
 * A free item's Amen: the tap shows at once and goes back when the server refuses. A sample keeps
 * its Amen on the screen only.
 */
export function useFreeAmen(item: { id: string; amens: number; amened: boolean; sample: boolean }) {
  const { session } = useSession();
  const toast = useToast();
  const [state, setState] = useState({ amens: item.amens, amened: item.amened });
  const ticket = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    ticket.current++;
    setState({ amens: item.amens, amened: item.amened });
  }, [item.id, item.amens, item.amened]);

  function toggle() {
    if (!item.sample && !session) return goSignIn(`/free-item/${item.id}`);
    const before = state;
    const on = !before.amened;
    setState({ amened: on, amens: Math.max(0, before.amens + (on ? 1 : -1)) });
    if (item.sample) return;
    const mine = ++ticket.current;
    // One after another: a quick on-then-off must not reach the server out of order.
    const sent = queue.current.then(() => setFreeAmen({ id: item.id, on }));
    queue.current = sent.catch(() => undefined);
    sent
      .then((answer) => {
        if (mine === ticket.current) setState(answer);
      })
      .catch(() => {
        if (mine === ticket.current) setState(before);
        toast.show({ message: "That didn't go through. Check your connection and try again." });
      });
  }
  return { ...state, toggle };
}
