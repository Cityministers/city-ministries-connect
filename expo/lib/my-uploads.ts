import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { listMyUploads, type ListMyUploadsOutput } from "@/lib/api.gen";

export type MyShot = ListMyUploadsOutput["shots"][number];
export type MyFreeItem = ListMyUploadsOutput["freeItems"][number];

export { freeState, shotState } from "./my-uploads-words";

/** The signed-in member's own shots and free items, read again whenever the page comes back into view. */
export function useMyUploads() {
  const [data, setData] = useState<ListMyUploadsOutput | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setData(await listMyUploads());
    } catch {
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return {
    shots: data?.shots,
    freeItems: data?.freeItems,
    status: data ? ("ready" as const) : failed ? ("failed" as const) : ("loading" as const),
    reload,
    /** Drops one from the list at once; the server call follows. */
    dropShot: (id: string) =>
      setData((d) => (d ? { ...d, shots: d.shots.filter((s) => s.id !== id) } : d)),
    dropFreeItem: (id: string) =>
      setData((d) => (d ? { ...d, freeItems: d.freeItems.filter((f) => f.id !== id) } : d)),
  };
}
