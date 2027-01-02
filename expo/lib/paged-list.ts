import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

export type ListPage<T> = { items: T[]; next?: string | null };
export type ListStatus = "loading" | "ready" | "failed";

/**
 * A full list's first page and its continuation. The request ticket keeps a slow earlier search
 * from replacing a newer one; the cursor is the server's, not an offset that can skip new rows.
 */
export function usePagedList<T>(loadPage: (after?: string) => Promise<ListPage<T>>) {
  const [items, setItems] = useState<T[] | undefined>(undefined);
  const [next, setNext] = useState<string | null>(null);
  const [status, setStatus] = useState<ListStatus>("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const ticket = useRef(0);

  const refresh = useCallback(async () => {
    const own = ++ticket.current;
    setItems(undefined);
    setNext(null);
    setStatus("loading");
    setMoreFailed(false);
    try {
      const page = await loadPage();
      if (own !== ticket.current) return;
      setItems(page.items);
      setNext(page.next ?? null);
      setStatus("ready");
    } catch {
      if (own !== ticket.current) return;
      setStatus("failed");
    }
  }, [loadPage]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const more = useCallback(async () => {
    if (!next || loadingMore) return;
    const own = ticket.current;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const page = await loadPage(next);
      if (own !== ticket.current) return;
      setItems((current) => [...(current ?? []), ...page.items]);
      setNext(page.next ?? null);
    } catch {
      if (own === ticket.current) setMoreFailed(true);
    } finally {
      if (own === ticket.current) setLoadingMore(false);
    }
  }, [loadPage, loadingMore, next]);

  return { items, next, status, loadingMore, moreFailed, refresh, more };
}
