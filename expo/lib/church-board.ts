import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import {
  ApiError,
  getChurchBoard,
  listChurchPrayers,
  type GetChurchBoardOutput,
  type ListChurchPrayersOutput,
} from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export { waitingCount } from "./church-board-count";

export type ChurchBoard = GetChurchBoardOutput;
export type BoardRequest = ChurchBoard["waiting"][number];
export type BoardPrayer = ChurchBoard["prayers"][number];
export type BoardMember = ChurchBoard["members"][number];
export type JoinRequest = ChurchBoard["requests"][number];
export type ChurchWall = ListChurchPrayersOutput;
export type WallPrayer = ChurchWall["prayers"][number];

/** What a church and its moderators look after. Read again each time the page comes back into view. */
export function useChurchBoard(churchId: string) {
  const [board, setBoard] = useState<ChurchBoard | undefined>();
  const [problem, setProblem] = useState<"" | "closed" | "failed">("");
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const answer = await getChurchBoard({ churchId });
      if (ticket !== latest.current) return;
      setBoard(answer);
      setProblem("");
    } catch (failure) {
      if (ticket !== latest.current) return;
      setProblem(failure instanceof ApiError && failure.status === 403 ? "closed" : "failed");
    }
  }, [churchId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  /** Change what the page shows right away; the server's answer follows. */
  const patch = useCallback((change: (board: ChurchBoard) => ChurchBoard) => {
    latest.current++;
    setBoard((now) => (now ? change(now) : now));
  }, []);

  return { board, problem, reload, patch };
}

/** A church's prayer wall, for everyone who opens the church's page. */
export function useChurchWall(churchId: string) {
  const { session, loading } = useSession();
  const uid = session?.user.id;
  const [wall, setWall] = useState<ChurchWall | undefined>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (loading) return;
    const ticket = ++latest.current;
    try {
      const answer = await listChurchPrayers({ churchId });
      if (ticket !== latest.current) return;
      setWall(answer);
      setFailed(false);
    } catch {
      if (ticket === latest.current) setFailed(true);
    }
    // The wall is read again when the member signs in or out: what they may do there changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churchId, loading, uid]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const drop = useCallback((id: string) => {
    latest.current++;
    setWall((now) => (now ? { ...now, prayers: now.prayers.filter((p) => p.id !== id) } : now));
  }, []);

  return { wall, failed, reload, drop };
}
