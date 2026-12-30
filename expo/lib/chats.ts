import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import {
  getConversation,
  listConversations,
  listFriends,
  markConversationRead,
  type GetConversationOutput,
  type ListConversationsOutput,
  type ListFriendsOutput,
} from "@/lib/api.gen";

export type Chat = ListConversationsOutput["conversations"][number];
export type Thread = GetConversationOutput;
export type ChatMessage = Thread["messages"][number];
export type Friends = ListFriendsOutput;
export type FriendEntry = Friends["friends"][number];

/** Reads something each time its page comes into view; an older answer never replaces a newer one. */
function useOnFocus<T>(read: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);
  const reload = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const answer = await read();
      if (ticket !== latest.current) return;
      setData(answer);
      setFailed(false);
    } catch {
      if (ticket === latest.current) setFailed(true);
    }
  }, [read]);
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  return { data, setData, failed: failed && !data, reload };
}

/** The member's conversations, newest first. */
export function useChats() {
  return useOnFocus(listConversations);
}

/** One conversation; opening it marks it read. */
export function useThread(id: string) {
  const read = useCallback(async () => {
    const thread = await getConversation({ id });
    void markConversationRead({ id }).catch(() => undefined);
    return thread;
  }, [id]);
  return useOnFocus(read);
}

/** The member's friends, the requests waiting for them and the ones they sent. */
export function useFriends() {
  return useOnFocus(listFriends);
}
