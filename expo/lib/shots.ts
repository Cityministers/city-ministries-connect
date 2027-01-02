import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { listShots, type ListShotsOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";
import { SHOW_SAMPLES } from "./samples";

export { lengthProblem, shotKind, shotLength } from "./shot-words";

type Listed = ListShotsOutput["shots"][number];

/** A shot as the app shows it: a member's neighborhood video, or a sample with a bundled picture. */
export type ShotItem = Omit<Listed, "kind"> & {
  kind: string;
  sample?: boolean;
  picture?: number;
};

export const SHOW_SHOT_SAMPLES = SHOW_SAMPLES;

/** Where the sample videos are kept; they go when the samples go. */
const SAMPLE_VIDEO_HOST = "https://cityministers.com";

const SAMPLES: {
  title: string;
  kind: string;
  author: string;
  place: string;
  seconds: number;
  description: string;
  picture: number;
  video: string;
}[] = [
  {
    title: "A walk down our street",
    kind: "tour",
    author: "Ruth A.",
    place: "Sample City",
    seconds: 10,
    description: "A quick look at the block and the neighbors who make it home.",
    picture: require("../assets/shot-samples/walk.jpg"),
    video: "/__l5e/assets-v1/efcd8ff5-4a76-45a9-b970-a5e92382b998/walk.mp4",
  },
  {
    title: "Planting day at the garden",
    kind: "tour",
    author: "Priya N.",
    place: "Sample City",
    seconds: 10,
    description: "The community garden beds are ready for spring. Come dig with us.",
    picture: require("../assets/shot-samples/garden.jpg"),
    video: "/__l5e/assets-v1/479dd08e-0385-4e47-9c8b-b502af2b301c/garden.mp4",
  },
  {
    title: "Inside the food pantry",
    kind: "tour",
    author: "Esther K.",
    place: "Sample City",
    seconds: 10,
    description: "What a Saturday morning at the pantry looks like.",
    picture: require("../assets/shot-samples/pantry.jpg"),
    video: "/__l5e/assets-v1/94265b3e-606f-4565-a6c1-1936731856f9/pantry.mp4",
  },
  {
    title: "Fixing Mrs. Lee's porch",
    kind: "tour",
    author: "Marcus R.",
    place: "Sample City",
    seconds: 10,
    description: "Two neighbors, one afternoon, and steps that are safe again.",
    picture: require("../assets/shot-samples/porch.jpg"),
    video: "/__l5e/assets-v1/bd9fd9f7-c98c-4fd8-b730-dc8cd89bc396/porch.mp4",
  },
  {
    title: "This corner needs a light",
    kind: "concern",
    author: "Daniel O.",
    place: "Sample City",
    seconds: 10,
    description: "The streetlight has been out for weeks and the sidewalk is broken.",
    picture: require("../assets/shot-samples/corner.jpg"),
    video: "/__l5e/assets-v1/e1bf6062-8d31-4f11-bdee-1c706bb42f25/corner.mp4",
  },
];

export function sampleShots(): ShotItem[] {
  return SAMPLES.map(({ video, ...sample }, i) => ({
    ...sample,
    id: `sample-${i}`,
    coverUrl: null,
    videoUrl: `${SAMPLE_VIDEO_HOST}${video}`,
    mine: false,
    waiting: false,
    postedAt: new Date().toISOString(),
    sample: true,
  }));
}
export function sampleShot(id: string | undefined): ShotItem | undefined {
  return SHOW_SHOT_SAMPLES ? sampleShots().find((shot) => shot.id === id) : undefined;
}

/** Approved shots, newest first; with `zip` only that area, with `id` only that one. */
export function useShots(zip = "", id = "") {
  const { session, loading } = useSession();
  const [shots, setShots] = useState<ShotItem[] | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [ticket, setTicket] = useState(0);
  const skip = Boolean(id && sampleShot(id));
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (loading || skip) return;
      void listShots(id ? { id } : zip ? { zip } : {})
        .then((result) => {
          if (!live) return;
          setShots(result.shots);
          setFailed(false);
        })
        .catch(() => {
          if (live) setFailed(true);
        });
      return () => {
        live = false;
      };
    }, [session?.user.id, loading, zip, id, ticket, skip]),
  );
  return {
    shots,
    status: shots ? ("ready" as const) : failed ? ("failed" as const) : ("loading" as const),
    retry: () => {
      setFailed(false);
      setTicket((n) => n + 1);
    },
  };
}
