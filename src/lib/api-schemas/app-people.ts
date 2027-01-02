import { z } from "zod/v4";

import { Deal } from "./app-agreements";

/** A person, named by one of their active ministry posts so the phone never handles a member's own id. */
export const MinisterRef = z.object({ id: z.uuid() });

/** Where two members stand: no tie, the caller asked, the other asked, or friends. */
export const FriendState = z.enum(["none", "requested", "incoming", "friends"]);
export type FriendState = z.infer<typeof FriendState>;

/** What the caller has done on a person's page. `self` is the caller's own page: no buttons apply. */
export const Ties = z.object({
  amens: z.number(),
  amened: z.boolean(),
  following: z.boolean(),
  friend: FriendState,
  self: z.boolean(),
});

export const SetAmen = z.object({ id: z.uuid(), on: z.boolean() });
export const SetFollow = z.object({ id: z.uuid(), on: z.boolean() });
/** `want` true asks (or accepts their request); false cancels, declines or unfriends. */
export const SetFriend = z.object({ id: z.uuid(), want: z.boolean() });

type FriendRow = { requester_id: string; status: string };

/** How a stored tie reads to one of its two members. */
export function friendState(row: FriendRow | null | undefined, me: string): FriendState {
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  return row.requester_id === me ? "requested" : "incoming";
}

/**
 * What a tap does. Only the member who was asked can accept; asking twice changes nothing, and
 * saying no ends whatever tie there is.
 */
export function friendMove(
  state: FriendState,
  want: boolean,
): "ask" | "accept" | "end" | "nothing" {
  if (!want) return state === "none" ? "nothing" : "end";
  if (state === "none") return "ask";
  if (state === "incoming") return "accept";
  return "nothing";
}

/** One row on the Friends page. `id` names the tie, never the member. */
export const FriendEntry = z.object({ id: z.uuid(), name: z.string() });
export const FriendList = z.object({
  /** People who asked the caller. */
  requests: z.array(FriendEntry),
  friends: z.array(FriendEntry),
  /** People the caller asked who have not answered. */
  sent: z.array(FriendEntry),
});
export const FriendAnswer = z.object({ id: z.uuid(), accept: z.boolean() });

/** The website's own limit on one message. */
export const CHAT_LIMITS = { body: { min: 1, max: 1000 } } as const;
const Body = z.string().trim().min(CHAT_LIMITS.body.min).max(CHAT_LIMITS.body.max);

export const NewContact = z.object({ id: z.uuid(), body: Body });
export const NewReply = z.object({ conversationId: z.uuid(), body: Body });

export const Conversation = z.object({
  id: z.uuid(),
  otherName: z.string(),
  /** The post the conversation is about, or "" when it is gone. */
  subject: z.string(),
  lastMessage: z.string(),
  lastMessageAt: z.iso.datetime({ offset: true }),
  unread: z.boolean(),
});
export const ConversationList = z.object({ conversations: z.array(Conversation) });

export const ChatMessage = z.object({
  id: z.uuid(),
  body: z.string(),
  mine: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});
export const Thread = z.object({
  otherName: z.string(),
  subject: z.string(),
  messages: z.array(ChatMessage),
  /** Where the agreement stands, when the conversation is about a free item or a ministry. */
  deal: Deal.nullable().default(null),
});

/** A first message about a ministry, a need or a prayer posted with a name. */
export const NewPostContact = z.object({ kind: z.enum(["ministry", "need", "prayer"]), id: z.uuid(), body: Body });
/** The one-tap "Are you available?" about a ministry or a need. */
export const QuickAsk = z.object({ kind: z.enum(["ministry", "need"]), id: z.uuid() });

/** Whether a conversation has something the member has not seen: a newer message from the other person. */
export function isUnread(
  last: { sender_id: string; created_at: string } | undefined,
  me: string,
  lastReadAt: string | null | undefined,
): boolean {
  if (!last || last.sender_id === me) return false;
  return !lastReadAt || new Date(last.created_at).getTime() > new Date(lastReadAt).getTime();
}
