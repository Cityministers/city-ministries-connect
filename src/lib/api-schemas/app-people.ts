import { z } from "zod/v4";

import { Deal } from "./app-agreements";

/** A person, named by one of their active ministry posts so the phone never handles a member's own id. */
/** Names a person: one of their ministry posts, or the member reference the server hands out. */
export const PersonId = z.string().min(36).max(40);
export const MinisterRef = z.object({ id: PersonId });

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

export const SetAmen = z.object({ id: PersonId, on: z.boolean() });
export const SetFollow = z.object({ id: PersonId, on: z.boolean() });
/** `want` true asks (or accepts their request); false cancels, declines or unfriends. */
export const SetFriend = z.object({ id: PersonId, want: z.boolean() });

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

export const NewContact = z.object({ id: PersonId, body: Body });
/** One photo or one video can ride along with a message. */
export const MESSAGE_MEDIA = { photoBytes: 700_000 } as const;
/** What a message says when it carries a photo or a video and no words. */
export const MEDIA_WORDS = { photo: "Sent a photo", video: "Sent a video" } as const;

export const NewReply = z.object({
  conversationId: z.uuid(),
  /** May be empty when a photo or a video is attached. */
  body: z.string().trim().max(CHAT_LIMITS.body.max),
  /** A photo as base64, already shrunk by the phone. */
  photo: z.string().max(Math.ceil(MESSAGE_MEDIA.photoBytes / 3) * 4).optional(),
  /** A video the phone already sent to the address `startMessageVideo` handed out. */
  video: z
    .object({
      uploadId: z.string().regex(/^[0-9a-f-]{36}\.(mp4|mov)$/),
      /** Up to three stills from the video as base64 JPEG, looked at before the video is sent on. */
      frames: z.array(z.string().max(400_000)).max(3).optional(),
    })
    .optional(),
});
export const NewMessageVideo = z.object({
  conversationId: z.uuid(),
  type: z.enum(["video/mp4", "video/quicktime"]),
});

/** Why a message cannot be sent as written, or "" when it can: it needs words or one attachment. */
export function replyProblem(reply: { body: string; photo?: string | undefined; video?: unknown }): string {
  if (reply.photo && reply.video) return "Send the photo and the video as two messages.";
  if (!reply.photo && !reply.video && reply.body.trim().length < CHAT_LIMITS.body.min)
    return "Write a message, or add a photo or video.";
  return "";
}

/** The words stored with a message: the member's own, or a plain line naming the attachment. */
export function replyWords(body: string, kind: "photo" | "video" | null): string {
  return body.trim() || (kind ? MEDIA_WORDS[kind] : "");
}

/** Whether a message's words are only the line that names its attachment, which the app need not repeat. */
export function onlyNamesMedia(body: string, video: boolean): boolean {
  return body === MEDIA_WORDS[video ? "video" : "photo"];
}

/** An attachment is kept only in its own conversation's folder, so a message can never point elsewhere. */
export function ownMessageMedia(path: string, conversationId: string): boolean {
  return path.startsWith(`${conversationId}/`) && !path.includes("..");
}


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
  /** A photo or a video sent with the message, at an address that expires. */
  media: z.object({ video: z.boolean(), url: z.string() }).nullable().default(null),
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
/** The one-tap "Still available?" about a ministry or a need. */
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
