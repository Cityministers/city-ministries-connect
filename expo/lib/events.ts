import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { listCommunityEvents, type GetCommunityEventOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

/** `picture` is a bundled sample picture; real events carry none yet. */
export type EventItem = Omit<GetCommunityEventOutput, "id"> & {
  id: string;
  sample?: boolean;
  picture?: number;
};
const SAMPLE_PICTURES: number[] = [
  require("../assets/event-samples/dinner.jpg"),
  require("../assets/event-samples/cleanup.jpg"),
  require("../assets/event-samples/games.jpg"),
  require("../assets/event-samples/pantry.jpg"),
];
export const SHOW_EVENT_SAMPLES = true;
export function sampleEvents(): EventItem[] {
  const titles = [
    "Community Dinner",
    "Neighborhood Cleanup",
    "Family Game Night",
    "Food Pantry Day",
  ];
  const hosts = [
    "Grace Neighborhood Church",
    "Hope Community Church",
    "Cornerstone Fellowship",
    "New Life Church",
  ];
  return titles.map((title, i) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + i + 3);
    date.setUTCHours(18, 0, 0, 0);
    return {
      id: `sample-${i}`,
      churchId: "",
      title,
      host: hosts[i] ?? "Sample church",
      description:
        [
          "Share a warm meal and get to know neighbors.",
          "Help care for our neighborhood. Supplies provided.",
          "An evening of board games for all ages.",
          "Free groceries and a friendly welcome for neighbors.",
        ][i] ?? "",
      startsAt: date.toISOString(),
      timeZone: "America/Los_Angeles",
      venue: "Sample church community hall",
      city: "Sample City",
      zip: "",
      mine: false,
      canEdit: false,
      canceled: false,
      sample: true,
      picture: SAMPLE_PICTURES[i],
    };
  });
}
export function eventWhen(event: EventItem) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: event.timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(event.startsAt));
}
/** Upcoming events; with `zip`, only those in that area. */
export function useEvents(zip = "") {
  const { session, loading } = useSession();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [failed, setFailed] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [ticket, setTicket] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (loading) return;
      setWaiting(true);
      setEvents([]);
      void listCommunityEvents(zip ? { zip } : {})
        .then((r) => {
          if (live) {
            setEvents(r.events);
            setFailed(false);
          }
        })
        .catch(() => {
          if (live) setFailed(true);
        })
        .finally(() => {
          if (live) setWaiting(false);
        });
      return () => {
        live = false;
      };
    }, [session?.user.id, loading, zip, ticket]),
  );
  return { events, failed, waiting, retry: () => setTicket((n) => n + 1) };
}
