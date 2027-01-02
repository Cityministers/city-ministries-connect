import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { listMinisters, type ListMinistersOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";
import { SHOW_SAMPLES } from "./samples";

/** A person offering to serve; a sample carries a bundled `picture` instead of a photo address. */
export type Minister = ListMinistersOutput["people"][number] & { picture?: number };

/**
 * Sample people for trying out the home page's row and a person's page. They live only in the
 * app, never in the database. Set SHOW_MINISTER_SAMPLES to false (or delete this block and
 * assets/minister-samples) once real members fill the row.
 */
export const SHOW_MINISTER_SAMPLES = SHOW_SAMPLES;
const sample = (
  key: string,
  name: string,
  place: string,
  picture: number,
  offers: [wayId: string, title: string][],
): Minister => ({
  id: `sample-${key}`,
  name,
  place,
  photoUrl: null,
  picture,
  offers: offers.map(([wayId, title]) => ({ id: `sample-${key}-${wayId}`, title, wayId })),
});
export const SAMPLE_MINISTERS: readonly Minister[] = [
  sample("ruth", "Ruth A.", "Portland, OR 97211", require("../assets/minister-samples/ruth.jpg"), [
    ["pray-with-or-for-someone", "Pray with or for someone"],
    ["dine-in-dinner-host", "Sunday dinner at my table"],
    ["reach-out-to-hurting", "A listening ear"],
    ["lend-a-book", "Lend a book"],
  ]),
  sample(
    "marcus",
    "Marcus R.",
    "Portland, OR 97206",
    require("../assets/minister-samples/marcus.jpg"),
    [
      ["help-with-handyman-services", "Small home repairs"],
      ["help-move-or-labor", "Help moving"],
    ],
  ),
  sample(
    "esther",
    "Esther K.",
    "Portland, OR 97209",
    require("../assets/minister-samples/esther.jpg"),
    [
      ["babysit", "Babysitting"],
      ["buy-or-give-food", "Home-cooked meals"],
      ["coffee-chat", "Coffee chat"],
    ],
  ),
  sample(
    "samuel",
    "Samuel T.",
    "Portland, OR 97202",
    require("../assets/minister-samples/samuel.jpg"),
    [
      ["a-local-ride", "Rides to appointments"],
      ["fishing-or-camping", "Fishing trips"],
    ],
  ),
  sample(
    "priya",
    "Priya N.",
    "Portland, OR 97214",
    require("../assets/minister-samples/priya.jpg"),
    [
      ["community-service", "Community garden help"],
      ["free-clothes", "Free clothes"],
      ["host-small-group-meeting", "Host a small group"],
    ],
  ),
  sample(
    "daniel",
    "Daniel O.",
    "Portland, OR 97217",
    require("../assets/minister-samples/daniel.jpg"),
    [
      ["walk-your-dog", "Dog walking"],
      ["game-nite-or-play-date", "Game night"],
    ],
  ),
];
export const sampleMinister = (id: string) =>
  SHOW_MINISTER_SAMPLES ? SAMPLE_MINISTERS.find((person) => person.id === id) : undefined;

// People offering their service, shared by the home page's row and a person's own page.
let cache: Minister[] | undefined;
let cacheFor = "";
let failed = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

type Near = { zip: string; people: Minister[] | undefined; failed: boolean };

/** People offering to serve; with `zip`, only that area, kept apart from the list a person's page reads. */
export function useMinisters(zip = "", id = "") {
  const [near, setNear] = useState<Near>({ zip: "", people: undefined, failed: false });
  const { session, loading } = useSession();
  // Names and pictures are for signed-in members, so a list read as a visitor is never reused.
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
    if (loading) return;
    const ticket = ++latest.current;
    try {
      const { people } = await listMinisters(id ? { id } : zip ? { zip } : {});
      if (ticket !== latest.current) return;
      if (key) {
        setNear({ zip: key, people, failed: false });
        return;
      }
      cache = people;
      cacheFor = who;
      failed = false;
    } catch {
      if (ticket !== latest.current) return;
      if (key) {
        setNear({ zip: key, people: undefined, failed: true });
        return;
      }
      failed = true;
    }
    tell();
  }, [loading, who, zip, id, key]);

  // Read again whenever the page comes back into view: someone may have posted or been blocked meanwhile.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const mine = near.zip === key ? near : undefined;
  const people = key ? mine?.people : cacheFor === who ? cache : undefined;
  const broke = key ? Boolean(mine?.failed) : failed;
  return {
    people,
    status: people ? ("ready" as const) : broke ? ("failed" as const) : ("loading" as const),
    reload,
  };
}

/** What to call a person whose name the caller may not see. */
export const ministerName = (person: Minister) => person.name ?? "A neighbor";
