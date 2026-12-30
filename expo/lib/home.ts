import { useCallback, useEffect, useState } from "react";

import { getHome, type GetHomeOutput } from "@/lib/api.gen";
import type { Way } from "@/lib/ways";

// The last answer, so the home screen is never blank on return and a way opens at once.
let cache: GetHomeOutput | undefined;

export function useHome() {
  const [state, setState] = useState<{ status: "loading" | "ready" | "failed"; data: GetHomeOutput | undefined }>(
    () => ({ status: cache ? "ready" : "loading", data: cache }),
  );

  const run = useCallback(async () => {
    setState((s) => ({ status: s.data ? "ready" : "loading", data: s.data }));
    try {
      const data = await getHome();
      cache = data;
      setState({ status: "ready", data });
    } catch {
      setState((s) => ({ status: s.data ? "ready" : "failed", data: s.data }));
    }
  }, []);

  useEffect(() => {
    void run();
  }, [run]);

  return { ...state, retry: () => void run() };
}

export function findWay(id: string): Way | undefined {
  return cache?.ways.find((w) => w.id === id);
}
