// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddChurchPhotoInput {
  id: string;
  photo: string;
}
export interface AddChurchPhotoOutput {
  id: string;
  url: string;
  video: boolean;
}
export function addChurchPhoto(input: AddChurchPhotoInput): Promise<AddChurchPhotoOutput> {
  return api.post<AddChurchPhotoOutput>(`/api/public/app-church-media`, input);
}

export interface AddContactInput {
  name: string;
  profession?: string;
  /**
   * @maxItems 60
   */
  gifts?: string[];
  phone?: string;
  email?: string;
  notes?: string;
  photo?: string;
}
export interface AddContactOutput {
  id: string;
  name: string;
  profession: string;
  gifts: string[];
  phone: string;
  email: string;
  notes: string;
  photoUrl: string | null;
}
/** A member saves someone to their own contact list. */
export function addContact(input: AddContactInput): Promise<AddContactOutput> {
  return api.post<AddContactOutput>(`/api/public/app-contacts`, input);
}

export interface AddEventCommentInput {
  id: string;
  body: string;
}
export interface AddEventCommentOutput {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  mine: boolean;
  canRemove: boolean;
  personId: string | null;
}
export function addEventComment(input: AddEventCommentInput): Promise<AddEventCommentOutput> {
  return api.post<AddEventCommentOutput>(`/api/public/app-event-comments`, input);
}

export interface AddEventPhotoInput {
  id: string;
  photo: string;
}
export interface AddEventPhotoOutput {
  id: string;
  video: boolean;
  url: string;
}
export function addEventPhoto(input: AddEventPhotoInput): Promise<AddEventPhotoOutput> {
  return api.post<AddEventPhotoOutput>(`/api/public/app-event-media`, input);
}

export interface AddFreeCommentInput {
  id: string;
  body: string;
}
export interface AddFreeCommentOutput {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  mine: boolean;
  canRemove: boolean;
  personId: string | null;
}
export function addFreeComment(input: AddFreeCommentInput): Promise<AddFreeCommentOutput> {
  return api.post<AddFreeCommentOutput>(`/api/public/app-free-comments`, input);
}

export interface AddPrayerCommentInput {
  id: string;
  body: string;
}
export interface AddPrayerCommentOutput {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  mine: boolean;
  canRemove: boolean;
  personId: string | null;
}
export function addPrayerComment(input: AddPrayerCommentInput): Promise<AddPrayerCommentOutput> {
  return api.post<AddPrayerCommentOutput>(`/api/public/app-prayer-comments`, input);
}

export interface AddShotCommentInput {
  id: string;
  body: string;
}
export interface AddShotCommentOutput {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  mine: boolean;
  canRemove: boolean;
  personId: string | null;
}
export function addShotComment(input: AddShotCommentInput): Promise<AddShotCommentOutput> {
  return api.post<AddShotCommentOutput>(`/api/public/app-shot-comments`, input);
}

export interface AgreeInConversationInput {
  conversationId: string;
}
export interface AgreeInConversationOutput {
  ok: boolean;
}
/** The poster agrees to give their free item to, or to serve, the other person in a conversation; only that person may then leave hearts. */
export function agreeInConversation(input: AgreeInConversationInput): Promise<AgreeInConversationOutput> {
  return api.post<AgreeInConversationOutput>(`/api/public/app-agreements`, input);
}

export interface AnswerFriendRequestInput {
  id: string;
  accept: boolean;
}
export interface AnswerFriendRequestOutput {
  ok: boolean;
}
export function answerFriendRequest(input: AnswerFriendRequestInput): Promise<AnswerFriendRequestOutput> {
  return api.post<AnswerFriendRequestOutput>(`/api/public/app-friends`, input);
}

export interface AskIfAvailableInput {
  kind: "ministry" | "need";
  id: string;
}
export interface AskIfAvailableOutput {
  conversationId: string;
}
/** Sends the one-tap question "Still available?" about a ministry or a need; asking twice in a row sends nothing new. */
export function askIfAvailable(input: AskIfAvailableInput): Promise<AskIfAvailableOutput> {
  return api.post<AskIfAvailableOutput>(`/api/public/app-quick-ask`, input);
}

export interface BlockMemberInput {
  kind: "ministry" | "need" | "prayer" | "free" | "shot";
  id: string;
}
export interface BlockMemberOutput {
  id: string;
}
export function blockMember(input: BlockMemberInput): Promise<BlockMemberOutput> {
  return api.post<BlockMemberOutput>(`/api/public/app-blocks`, input);
}

export interface CancelCommunityEventInput {
  id: string;
}
export interface CancelCommunityEventOutput {
  ok: boolean;
}
export function cancelCommunityEvent(input: CancelCommunityEventInput): Promise<CancelCommunityEventOutput> {
  return api.delete<CancelCommunityEventOutput>(`/api/public/app-events` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface CloseFreeItemInput {
  id: string;
}
export interface CloseFreeItemOutput {
  ok: boolean;
}
/** Takes an item off a board: its giver marks it as taken or withdraws it while it waits, or the church or one of its moderators removes it. */
export function closeFreeItem(input: CloseFreeItemInput): Promise<CloseFreeItemOutput> {
  return api.delete<CloseFreeItemOutput>(`/api/public/app-free-items` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ContactEventHostInput {
  id: string;
  body: string;
}
export interface ContactEventHostOutput {
  conversationId: string;
}
export function contactEventHost(input: ContactEventHostInput): Promise<ContactEventHostOutput> {
  return api.post<ContactEventHostOutput>(`/api/public/app-event-contact`, input);
}

export interface ContactFreeGiverInput {
  id: string;
  body: string;
}
export interface ContactFreeGiverOutput {
  conversationId: string;
}
export function contactFreeGiver(input: ContactFreeGiverInput): Promise<ContactFreeGiverOutput> {
  return api.post<ContactFreeGiverOutput>(`/api/public/app-free-contact`, input);
}

export interface ContactMinisterInput {
  id: string;
  body: string;
}
export interface ContactMinisterOutput {
  conversationId: string;
}
export function contactMinister(input: ContactMinisterInput): Promise<ContactMinisterOutput> {
  return api.post<ContactMinisterOutput>(`/api/public/app-conversation`, input);
}

export interface ContactPosterInput {
  kind: "ministry" | "need" | "prayer";
  id: string;
  body: string;
}
export interface ContactPosterOutput {
  conversationId: string;
}
/** A first message to the member behind a ministry, a need or a prayer posted with a name; blocks apply. */
export function contactPoster(input: ContactPosterInput): Promise<ContactPosterOutput> {
  return api.put<ContactPosterOutput>(`/api/public/app-conversation`, input);
}

export interface ContactShotPosterInput {
  id: string;
  body: string;
}
export interface ContactShotPosterOutput {
  conversationId: string;
}
export function contactShotPoster(input: ContactShotPosterInput): Promise<ContactShotPosterOutput> {
  return api.post<ContactShotPosterOutput>(`/api/public/app-shot-contact`, input);
}

export interface CreateChurchInput {
  name: string;
  description?: string;
  address?: string;
  city?: string;
  zip?: string;
  serviceTimes?: string;
  phone?: string;
  website?: string;
}
export interface CreateChurchOutput {
  id: string;
  pending: boolean;
  located: boolean;
}
export function createChurch(input: CreateChurchInput): Promise<CreateChurchOutput> {
  return api.post<CreateChurchOutput>(`/api/public/app-churches`, input);
}

export interface CreateCommunityEventInput {
  churchId: string;
  title: string;
  description: string;
  localTime: string;
  timeZone: string;
  venue: string;
  city: string;
  zip: string;
  audience?: "public" | "church";
}
export interface CreateCommunityEventOutput {
  id: string;
}
export function createCommunityEvent(input: CreateCommunityEventInput): Promise<CreateCommunityEventOutput> {
  return api.post<CreateCommunityEventOutput>(`/api/public/app-events`, input);
}

export interface CreateMinistryInput {
  title: string;
  description: string;
  city?: string;
  zip?: string;
  wayId?: string;
  verseRef?: string;
  verseText?: string;
  audience?: "public" | "church" | "profile";
}
export interface CreateMinistryOutput {
  id: string;
  pending: boolean;
}
export function createMinistry(input: CreateMinistryInput): Promise<CreateMinistryOutput> {
  return api.post<CreateMinistryOutput>(`/api/public/app-ministries`, input);
}

export interface CreateNeedInput {
  title: string;
  description: string;
  city?: string;
  zip?: string;
  wayId?: string;
  audience?: "public" | "church" | "profile";
}
export interface CreateNeedOutput {
  id: string;
  pending: boolean;
}
export function createNeed(input: CreateNeedInput): Promise<CreateNeedOutput> {
  return api.post<CreateNeedOutput>(`/api/public/app-needs`, input);
}

export interface CreatePrayerInput {
  title: string;
  body: string;
  city?: string;
  zip?: string;
  anonymous?: boolean;
  churchId?: string;
  audience?: "public" | "church" | "profile";
}
export interface CreatePrayerOutput {
  id: string;
  pending: boolean;
}
export function createPrayer(input: CreatePrayerInput): Promise<CreatePrayerOutput> {
  return api.post<CreatePrayerOutput>(`/api/public/app-prayers`, input);
}

export interface CreateProfileEventInput {
  title: string;
  description: string;
  localTime: string;
  timeZone: string;
  venue: string;
  city: string;
  zip: string;
}
export interface CreateProfileEventOutput {
  id: string;
}
/** Any member adds an event of their own. It shows on their profile only, never in Community events or on a church page. */
export function createProfileEvent(input: CreateProfileEventInput): Promise<CreateProfileEventOutput> {
  return api.post<CreateProfileEventOutput>(`/api/public/app-profile-events`, input);
}

export interface DecideBoardPostInput {
  linkId: string;
  decision: "approve" | "decline" | "remove";
  trust?: boolean;
}
export interface DecideBoardPostOutput {
  ok: boolean;
}
/** The church or a moderator lists, declines or takes down a post on the Ministry Board. */
export function decideBoardPost(input: DecideBoardPostInput): Promise<DecideBoardPostOutput> {
  return api.post<DecideBoardPostOutput>(`/api/public/app-church-board`, input);
}

export interface DecideFreeItemInput {
  id: string;
  decision: "approve" | "decline";
}
export interface DecideFreeItemOutput {
  ok: boolean;
}
/** The church, or one of its moderators, approves or declines an item waiting for its Free board. */
export function decideFreeItem(input: DecideFreeItemInput): Promise<DecideFreeItemOutput> {
  return api.patch<DecideFreeItemOutput>(`/api/public/app-free-items`, input);
}

export interface DecideJoinRequestInput {
  churchId: string;
  requestId: string;
  decision: "approve" | "decline";
}
export interface DecideJoinRequestOutput {
  ok: boolean;
}
export function decideJoinRequest(input: DecideJoinRequestInput): Promise<DecideJoinRequestOutput> {
  return api.post<DecideJoinRequestOutput>(`/api/public/app-church-requests`, input);
}

export interface DeleteMyAccountOutput {
  ok: boolean;
}
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/app-me`);
}

export interface DeleteMyFreeItemInput {
  id: string;
}
export interface DeleteMyFreeItemOutput {
  ok: boolean;
}
/** The giver deletes their own free item for good, with its photo, Amens and comments. */
export function deleteMyFreeItem(input: DeleteMyFreeItemInput): Promise<DeleteMyFreeItemOutput> {
  return api.delete<DeleteMyFreeItemOutput>(`/api/public/app-my-uploads` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface DeleteMyPostInput {
  kind: "ministry" | "need" | "prayer";
  id: string;
}
export interface DeleteMyPostOutput {
  ok: boolean;
}
export function deleteMyPost(input: DeleteMyPostInput): Promise<DeleteMyPostOutput> {
  return api.delete<DeleteMyPostOutput>(`/api/public/app-my-posts` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface EditCommunityEventInput {
  churchId: string;
  title: string;
  description: string;
  localTime: string;
  timeZone: string;
  venue: string;
  city: string;
  zip: string;
  audience?: "public" | "church";
  id: string;
}
export interface EditCommunityEventOutput {
  id: string;
}
export function editCommunityEvent(input: EditCommunityEventInput): Promise<EditCommunityEventOutput> {
  return api.patch<EditCommunityEventOutput>(`/api/public/app-events`, input);
}

export interface FindPlaceInput {
  q: string;
}
export interface FindPlaceOutput {
  place: {
    lat: number;
    lng: number;
  } | null;
}
export function findPlace(input: FindPlaceInput): Promise<FindPlaceOutput> {
  return api.get<FindPlaceOutput>(`/api/public/app-place` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface FinishChurchVideoInput {
  id: string;
  uploadId: string;
  /**
   * @maxItems 3
   */
  frames?: string[];
}
export interface FinishChurchVideoOutput {
  id: string;
  url: string;
  video: boolean;
}
export function finishChurchVideo(input: FinishChurchVideoInput): Promise<FinishChurchVideoOutput> {
  return api.patch<FinishChurchVideoOutput>(`/api/public/app-church-media`, input);
}

export interface FinishEventVideoInput {
  id: string;
  uploadId: string;
  /**
   * @maxItems 3
   */
  frames?: string[];
}
export interface FinishEventVideoOutput {
  id: string;
  video: boolean;
  url: string;
}
export function finishEventVideo(input: FinishEventVideoInput): Promise<FinishEventVideoOutput> {
  return api.patch<FinishEventVideoOutput>(`/api/public/app-event-media`, input);
}

export interface GetChurchInput {
  id: string;
}
export interface GetChurchOutput {
  church: {
    id: string;
    name: string;
    description: string;
    place: string;
    address: string | null;
    serviceTimes: string | null;
    phone: string | null;
    website: string | null;
    iconId: string | null;
    lat: number | null;
    lng: number | null;
  };
  media: {
    url: string;
    kind: "image" | "video" | "__unknown__";
  }[];
  membership: "none" | "pending" | "member" | "owner" | "__unknown__";
  board: {
    open: boolean;
    visible: boolean;
    posts: {
      kind: "ministry" | "need" | "__unknown__";
      id: string;
      title: string;
      body: string;
      author: string | null;
      wayId: string | null;
    }[];
  };
  free: {
    open: boolean;
    visible: boolean;
    canAdd: boolean;
    items: {
      id: string;
      title: string;
      description: string;
      giver: string | null;
      mine: boolean;
      photoUrl: string | null;
      anonymous: boolean;
    }[];
    canApprove: boolean;
    waiting: {
      id: string;
      title: string;
      description: string;
      giver: string | null;
      mine: boolean;
      photoUrl: string | null;
      anonymous: boolean;
    }[];
  };
  members: {
    visible: boolean;
    people: {
      ref: string;
      name: string;
      photoUrl: string | null;
      personId: string | null;
      me: boolean;
    }[];
    mine: boolean;
  };
  requests: number;
  manage: {
    role: "owner" | "moderator" | "__unknown__";
    waiting: number;
  } | null;
}
export function getChurch(input: GetChurchInput): Promise<GetChurchOutput> {
  return api.get<GetChurchOutput>(`/api/public/app-church` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"media":{"items":{"props":{"kind":{"enum":["image","video"]}}}},"membership":{"enum":["none","pending","member","owner"]},"board":{"props":{"posts":{"items":{"props":{"kind":{"enum":["ministry","need"]}}}}}},"manage":{"anyOf":{"object":{"props":{"role":{"enum":["owner","moderator"]}}}}}}}) as GetChurchOutput);
}

export interface GetChurchBoardInput {
  churchId: string;
}
export interface GetChurchBoardOutput {
  churchName: string;
  role: "owner" | "moderator" | "__unknown__";
  waiting: {
    linkId: string;
    kind: "ministry" | "need" | "__unknown__";
    postId: string;
    title: string;
    body: string;
    poster: string;
    place: string;
  }[];
  listed: {
    linkId: string;
    kind: "ministry" | "need" | "__unknown__";
    postId: string;
    title: string;
    body: string;
    poster: string;
    place: string;
  }[];
  prayers: {
    id: string;
    title: string;
    body: string;
    author: string | null;
    place: string;
  }[];
  requests: {
    id: string;
    name: string;
    askedAt: string;
  }[];
  members: {
    id: string;
    name: string;
    role: "member" | "moderator" | "__unknown__";
    since: string;
  }[];
}
/** What a church and its moderators look after: waiting posts and prayers, the board, requests and members. */
export function getChurchBoard(input: GetChurchBoardInput): Promise<GetChurchBoardOutput> {
  return api.get<GetChurchBoardOutput>(`/api/public/app-church-board` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"role":{"enum":["owner","moderator"]},"waiting":{"items":{"props":{"kind":{"enum":["ministry","need"]}}}},"listed":{"items":{"props":{"kind":{"enum":["ministry","need"]}}}},"members":{"items":{"props":{"role":{"enum":["member","moderator"]}}}}}}) as GetChurchBoardOutput);
}

export interface GetChurchEditingInput {
  id: string;
}
export interface GetChurchEditingOutput {
  details: {
    id: string;
    name: string;
    description: string;
    address: string;
    city: string;
    zip: string;
    serviceTimes: string;
    phone: string;
    website: string;
  };
  media: {
    id: string;
    url: string;
    video: boolean;
  }[];
}
/** A church's details and its photos and videos, for the church itself to edit. */
export function getChurchEditing(input: GetChurchEditingInput): Promise<GetChurchEditingOutput> {
  return api.get<GetChurchEditingOutput>(`/api/public/app-church-edit` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetCommunityEventInput {
  id: string;
}
export interface GetCommunityEventOutput {
  id: string;
  churchId: string;
  host: string;
  title: string;
  description: string;
  startsAt: string;
  timeZone: string;
  venue: string;
  city: string;
  zip: string;
  canceled: boolean;
  mine: boolean;
  canEdit: boolean;
  hostPhotoUrl: string | null;
  media: {
    id: string;
    video: boolean;
    url: string;
  }[];
  amens: number;
  amened: boolean;
  comments: number;
}
export function getCommunityEvent(input: GetCommunityEventInput): Promise<GetCommunityEventOutput> {
  return api.get<GetCommunityEventOutput>(`/api/public/app-event` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetConversationInput {
  id: string;
}
export interface GetConversationOutput {
  otherName: string;
  subject: string;
  messages: {
    id: string;
    body: string;
    mine: boolean;
    createdAt: string;
    media: {
      video: boolean;
      url: string;
    } | null;
  }[];
  deal: {
    kind: "free" | "service" | "__unknown__";
    canAgree: boolean;
    agreed: boolean;
    canReview: boolean;
    reviewed: boolean;
  } | null;
}
export function getConversation(input: GetConversationInput): Promise<GetConversationOutput> {
  return api.get<GetConversationOutput>(`/api/public/app-conversation` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"deal":{"anyOf":{"object":{"props":{"kind":{"enum":["free","service"]}}}}}}}) as GetConversationOutput);
}

export interface GetHeartsInput {
  id: string;
}
export interface GetHeartsOutput {
  hearts: number | null;
  reviews: number;
  notes: {
    id: string;
    hearts: number;
    note: string;
    author: string;
    createdAt: string;
  }[];
}
/** A person's hearts, named by one of their ministry posts: the average and count, and the notes for signed-in members. */
export function getHearts(input: GetHeartsInput): Promise<GetHeartsOutput> {
  return api.get<GetHeartsOutput>(`/api/public/app-agreements` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetHomeOutput {
  headline: string;
  tagline: string;
  ways: {
    id: string;
    label: string;
    tagline: string;
    tone: string;
    reflection: string[];
    scriptures: {
      reference: string;
      text: string;
    }[];
    caution: string[];
  }[];
  termsUrl: string;
  privacyUrl: string;
  siteUrl: string;
  resetPasswordUrl: string;
  about?: {
    heading: string;
    intro: string;
    mission: string;
    vision: string;
  };
}
export function getHome(): Promise<GetHomeOutput> {
  return api.get<GetHomeOutput>(`/api/public/app-home`);
}

export interface GetHomeChurchOutput {
  church: {
    id: string;
    name: string;
    place: string;
  } | null;
}
/** The church the member chose as their home church, when it is still listed. */
export function getHomeChurch(): Promise<GetHomeChurchOutput> {
  return api.get<GetHomeChurchOutput>(`/api/public/app-home-church`);
}

export interface GetMeOutput {
  id: string;
  email: string;
  emailConfirmed: boolean;
  name: string;
  city: string;
  zip: string;
  onboarded: boolean;
  photoUrl: string | null;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/app-me`);
}

export interface GetMinisterTiesInput {
  id: string;
}
export interface GetMinisterTiesOutput {
  amens: number;
  amened: boolean;
  following: boolean;
  friend: "none" | "requested" | "incoming" | "friends" | "__unknown__";
  self: boolean;
}
export function getMinisterTies(input: GetMinisterTiesInput): Promise<GetMinisterTiesOutput> {
  return api.get<GetMinisterTiesOutput>(`/api/public/app-people` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"friend":{"enum":["none","requested","incoming","friends"]}}}) as GetMinisterTiesOutput);
}

export interface LeaveChurchInput {
  churchId: string;
}
export interface LeaveChurchOutput {
  ok: boolean;
}
/** Withdraws a request to join, or leaves a church the member belongs to. */
export function leaveChurch(input: LeaveChurchInput): Promise<LeaveChurchOutput> {
  return api.delete<LeaveChurchOutput>(`/api/public/app-church` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface LeaveHeartsInput {
  conversationId: string;
  hearts: number;
  note?: string;
}
export interface LeaveHeartsOutput {
  ok: boolean;
}
/** The person the poster agreed with leaves 1 to 5 hearts and an optional note, once. */
export function leaveHearts(input: LeaveHeartsInput): Promise<LeaveHeartsOutput> {
  return api.put<LeaveHeartsOutput>(`/api/public/app-agreements`, input);
}

export interface ListBlockedMembersOutput {
  members: {
    id: string;
    name: string;
    blockedAt: string;
  }[];
}
export function listBlockedMembers(): Promise<ListBlockedMembersOutput> {
  return api.get<ListBlockedMembersOutput>(`/api/public/app-blocks`);
}

export interface ListChurchesInput {
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church" | "ministry";
}
export interface ListChurchesOutput {
  churches: {
    id: string;
    name: string;
    description: string;
    place: string;
    address: string | null;
    serviceTimes: string | null;
    phone: string | null;
    website: string | null;
    iconId: string | null;
    lat: number | null;
    lng: number | null;
  }[];
}
export function listChurches(input: ListChurchesInput = {}): Promise<ListChurchesOutput> {
  return api.get<ListChurchesOutput>(`/api/public/app-churches` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListChurchPrayersInput {
  churchId: string;
}
export interface ListChurchPrayersOutput {
  prayers: {
    id: string;
    title: string;
    body: string;
    author: string | null;
    place: string;
    mine: boolean;
  }[];
  canModerate: boolean;
}
/** A church's prayer wall: the prayers it approved, newest first. */
export function listChurchPrayers(input: ListChurchPrayersInput): Promise<ListChurchPrayersOutput> {
  return api.get<ListChurchPrayersOutput>(`/api/public/app-church-prayers` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListCommunityEventsInput {
  zip?: string;
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church" | "ministry";
  after?: string;
  full?: boolean;
}
export interface ListCommunityEventsOutput {
  events: {
    id: string;
    churchId: string;
    host: string;
    title: string;
    description: string;
    startsAt: string;
    timeZone: string;
    venue: string;
    city: string;
    zip: string;
    canceled: boolean;
    mine: boolean;
    canEdit: boolean;
    hostPhotoUrl: string | null;
    media: {
      id: string;
      video: boolean;
      url: string;
    }[];
    amens: number;
    amened: boolean;
    comments: number;
  }[];
  next?: string | null;
}
export function listCommunityEvents(input: ListCommunityEventsInput = {}): Promise<ListCommunityEventsOutput> {
  return api.get<ListCommunityEventsOutput>(`/api/public/app-events` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListContactsOutput {
  contacts: {
    id: string;
    name: string;
    profession: string;
    gifts: string[];
    phone: string;
    email: string;
    notes: string;
    photoUrl: string | null;
  }[];
  giftChoices: string[];
  inviteUrl: string;
  limit: number;
}
/** The member's own contact list by name, with the gifts a contact can be tagged with and the link to send in an invitation. */
export function listContacts(): Promise<ListContactsOutput> {
  return api.get<ListContactsOutput>(`/api/public/app-contacts`);
}

export interface ListConversationsOutput {
  conversations: {
    id: string;
    otherName: string;
    subject: string;
    lastMessage: string;
    lastMessageAt: string;
    unread: boolean;
  }[];
}
export function listConversations(): Promise<ListConversationsOutput> {
  return api.get<ListConversationsOutput>(`/api/public/app-messages`);
}

export interface ListEventCommentsInput {
  id: string;
}
export interface ListEventCommentsOutput {
  comments: {
    id: string;
    author: string;
    body: string;
    createdAt: string;
    mine: boolean;
    canRemove: boolean;
    personId: string | null;
  }[];
}
export function listEventComments(input: ListEventCommentsInput): Promise<ListEventCommentsOutput> {
  return api.get<ListEventCommentsOutput>(`/api/public/app-event-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListEventHostsOutput {
  churches: {
    id: string;
    name: string;
    city: string;
    zip: string;
  }[];
}
export function listEventHosts(): Promise<ListEventHostsOutput> {
  return api.get<ListEventHostsOutput>(`/api/public/app-event-hosts`);
}

export interface ListFreeCommentsInput {
  id: string;
}
export interface ListFreeCommentsOutput {
  comments: {
    id: string;
    author: string;
    body: string;
    createdAt: string;
    mine: boolean;
    canRemove: boolean;
    personId: string | null;
  }[];
}
export function listFreeComments(input: ListFreeCommentsInput): Promise<ListFreeCommentsOutput> {
  return api.get<ListFreeCommentsOutput>(`/api/public/app-free-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListFreeItemsInput {
  zip?: string;
  id?: string;
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church" | "ministry";
  after?: string;
  full?: boolean;
}
export interface ListFreeItemsOutput {
  items: {
    id: string;
    title: string;
    description: string;
    giver: string | null;
    mine: boolean;
    photoUrl: string | null;
    anonymous: boolean;
    place: string;
    church: {
      id: string;
      name: string;
    } | null;
    giverPhotoUrl: string | null;
    amens: number;
    amened: boolean;
    comments: number;
    personId: string | null;
  }[];
  next?: string | null;
}
/** The community free board: the newest things members are giving away to everyone. */
export function listFreeItems(input: ListFreeItemsInput = {}): Promise<ListFreeItemsOutput> {
  return api.get<ListFreeItemsOutput>(`/api/public/app-free-items` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListFriendsOutput {
  requests: {
    id: string;
    name: string;
  }[];
  friends: {
    id: string;
    name: string;
  }[];
  sent: {
    id: string;
    name: string;
  }[];
}
export function listFriends(): Promise<ListFriendsOutput> {
  return api.get<ListFriendsOutput>(`/api/public/app-friends`);
}

export interface ListJoinRequestsInput {
  churchId: string;
}
export interface ListJoinRequestsOutput {
  requests: {
    id: string;
    name: string;
    askedAt: string;
  }[];
}
/** The people waiting for a church's answer; only the church itself may read them. */
export function listJoinRequests(input: ListJoinRequestsInput): Promise<ListJoinRequestsOutput> {
  return api.get<ListJoinRequestsOutput>(`/api/public/app-church-requests` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMinistersInput {
  zip?: string;
  id?: string;
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church" | "ministry";
  after?: string;
  full?: boolean;
}
export interface ListMinistersOutput {
  people: {
    id: string;
    name: string | null;
    photoUrl: string | null;
    place: string;
    offers: {
      id: string;
      title: string;
      wayId: string | null;
    }[];
  }[];
  next?: string | null;
}
export function listMinisters(input: ListMinistersInput = {}): Promise<ListMinistersOutput> {
  return api.get<ListMinistersOutput>(`/api/public/app-ministers` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMinistriesOutput {
  posts: {
    id: string;
    title: string;
    body: string;
    place: string;
    author: string | null;
    lat: number | null;
    lng: number | null;
    verseRef: string | null;
    verseText: string | null;
    wayId: string | null;
    authorPhotoUrl: string | null;
    personId: string | null;
    mine: boolean;
    anonymous: boolean;
    praying: number;
    prayed: boolean;
    comments: number;
  }[];
}
export function listMinistries(): Promise<ListMinistriesOutput> {
  return api.get<ListMinistriesOutput>(`/api/public/app-ministries`);
}

export interface ListMyPostsOutput {
  posts: {
    id: string;
    kind: "ministry" | "need" | "prayer" | "__unknown__";
    title: string;
    body: string;
    city: string;
    zip: string;
    status: string;
    wayId: string | null;
    verseRef: string | null;
    verseText: string | null;
  }[];
}
export function listMyPosts(): Promise<ListMyPostsOutput> {
  return api.get<ListMyPostsOutput>(`/api/public/app-my-posts`).then((data) => _knownEnums(data, {"props":{"posts":{"items":{"props":{"kind":{"enum":["ministry","need","prayer"]}}}}}}) as ListMyPostsOutput);
}

export interface ListMyUploadsOutput {
  shots: {
    id: string;
    kind: "tour" | "concern" | "__unknown__";
    title: string;
    description: string;
    place: string;
    author: string | null;
    seconds: number;
    coverUrl: string | null;
    videoUrl: string | null;
    mine: boolean;
    personId: string | null;
    waiting: boolean;
    postedAt: string;
    authorPhotoUrl: string | null;
    amens: number;
    amened: boolean;
    comments: number;
    onHome: boolean;
    state: string;
  }[];
  freeItems: {
    id: string;
    title: string;
    photoUrl: string | null;
    state: string;
    church: {
      id: string;
      name: string;
    } | null;
  }[];
}
/** The member's own shots and free items, for their account page. */
export function listMyUploads(): Promise<ListMyUploadsOutput> {
  return api.get<ListMyUploadsOutput>(`/api/public/app-my-uploads`).then((data) => _knownEnums(data, {"props":{"shots":{"items":{"props":{"kind":{"enum":["tour","concern"]}}}}}}) as ListMyUploadsOutput);
}

export interface ListNeedsInput {
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church" | "ministry";
}
export interface ListNeedsOutput {
  posts: {
    id: string;
    title: string;
    body: string;
    place: string;
    author: string | null;
    lat: number | null;
    lng: number | null;
    verseRef: string | null;
    verseText: string | null;
    wayId: string | null;
    authorPhotoUrl: string | null;
    personId: string | null;
    mine: boolean;
    anonymous: boolean;
    praying: number;
    prayed: boolean;
    comments: number;
  }[];
}
export function listNeeds(input: ListNeedsInput = {}): Promise<ListNeedsOutput> {
  return api.get<ListNeedsOutput>(`/api/public/app-needs` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListNotificationsOutput {
  notifications: {
    id: string;
    title: string;
    body: string;
    createdAt: string;
    read: boolean;
    opens: string;
  }[];
  unread: number;
}
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/app-notifications`);
}

export interface ListPrayerCommentsInput {
  id: string;
}
export interface ListPrayerCommentsOutput {
  comments: {
    id: string;
    author: string;
    body: string;
    createdAt: string;
    mine: boolean;
    canRemove: boolean;
    personId: string | null;
  }[];
}
/** The kind words under a prayer, newest first; the same comments the website shows. */
export function listPrayerComments(input: ListPrayerCommentsInput): Promise<ListPrayerCommentsOutput> {
  return api.get<ListPrayerCommentsOutput>(`/api/public/app-prayer-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListPrayersInput {
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church" | "ministry";
}
export interface ListPrayersOutput {
  posts: {
    id: string;
    title: string;
    body: string;
    place: string;
    author: string | null;
    lat: number | null;
    lng: number | null;
    verseRef: string | null;
    verseText: string | null;
    wayId: string | null;
    authorPhotoUrl: string | null;
    personId: string | null;
    mine: boolean;
    anonymous: boolean;
    praying: number;
    prayed: boolean;
    comments: number;
  }[];
}
export function listPrayers(input: ListPrayersInput = {}): Promise<ListPrayersOutput> {
  return api.get<ListPrayersOutput>(`/api/public/app-prayers` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListProfilePostsInput {
  id: string;
}
export interface ListProfilePostsOutput {
  posts: {
    id: string;
    kind: "ministry" | "need" | "prayer" | "free" | "event" | "__unknown__";
    title: string;
    body: string;
    place: string;
    wayId: string | null;
    photoUrl: string | null;
    startsAt: string | null;
    timeZone: string | null;
    venue: string | null;
  }[];
}
/** The posts a member keeps on their own profile only, for signed-in members who open that profile. */
export function listProfilePosts(input: ListProfilePostsInput): Promise<ListProfilePostsOutput> {
  return api.get<ListProfilePostsOutput>(`/api/public/app-profile-posts` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"posts":{"items":{"props":{"kind":{"enum":["ministry","need","prayer","free","event"]}}}}}}) as ListProfilePostsOutput);
}

export interface ListShotCommentsInput {
  id: string;
}
export interface ListShotCommentsOutput {
  comments: {
    id: string;
    author: string;
    body: string;
    createdAt: string;
    mine: boolean;
    canRemove: boolean;
    personId: string | null;
  }[];
}
export function listShotComments(input: ListShotCommentsInput): Promise<ListShotCommentsOutput> {
  return api.get<ListShotCommentsOutput>(`/api/public/app-shot-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListShotsInput {
  zip?: string;
  id?: string;
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church" | "ministry";
  after?: string;
  full?: boolean;
  person?: string;
}
export interface ListShotsOutput {
  shots: {
    id: string;
    kind: "tour" | "concern" | "__unknown__";
    title: string;
    description: string;
    place: string;
    author: string | null;
    seconds: number;
    coverUrl: string | null;
    videoUrl: string | null;
    mine: boolean;
    personId: string | null;
    waiting: boolean;
    postedAt: string;
    authorPhotoUrl: string | null;
    amens: number;
    amened: boolean;
    comments: number;
    onHome: boolean;
  }[];
  next?: string | null;
}
export function listShots(input: ListShotsInput = {}): Promise<ListShotsOutput> {
  return api.get<ListShotsOutput>(`/api/public/app-shots` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"shots":{"items":{"props":{"kind":{"enum":["tour","concern"]}}}}}}) as ListShotsOutput);
}

export interface MarkConversationReadInput {
  id: string;
}
export interface MarkConversationReadOutput {
  ok: boolean;
}
export function markConversationRead(input: MarkConversationReadInput): Promise<MarkConversationReadOutput> {
  return api.patch<MarkConversationReadOutput>(`/api/public/app-conversation`, input);
}

export interface MarkNotificationsReadOutput {
  ok: boolean;
}
export function markNotificationsRead(): Promise<MarkNotificationsReadOutput> {
  return api.post<MarkNotificationsReadOutput>(`/api/public/app-notifications`);
}

export interface ModerateChurchPrayerInput {
  id: string;
  action: "approve" | "decline" | "hide" | "remove";
}
export interface ModerateChurchPrayerOutput {
  ok: boolean;
}
/** The church or a moderator approves or declines a waiting prayer, or hides or removes one on the wall. */
export function moderateChurchPrayer(input: ModerateChurchPrayerInput): Promise<ModerateChurchPrayerOutput> {
  return api.post<ModerateChurchPrayerOutput>(`/api/public/app-church-prayers`, input);
}

export interface OfferFreeItemInput {
  churchId?: string;
  title: string;
  description?: string;
  photo: string;
  anonymous?: boolean;
  audience?: "public" | "church" | "profile";
}
export interface OfferFreeItemOutput {
  id: string;
  pending: boolean;
}
/** A member offers something at no cost: on the community board at once, or on a church's board, where it waits for that church's approval. */
export function offerFreeItem(input: OfferFreeItemInput): Promise<OfferFreeItemOutput> {
  return api.post<OfferFreeItemOutput>(`/api/public/app-free-items`, input);
}

export interface RemoveChurchMediaInput {
  id: string;
  mediaId: string;
}
export interface RemoveChurchMediaOutput {
  ok: boolean;
}
export function removeChurchMedia(input: RemoveChurchMediaInput): Promise<RemoveChurchMediaOutput> {
  return api.delete<RemoveChurchMediaOutput>(`/api/public/app-church-media` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveChurchMemberInput {
  churchId: string;
  memberId: string;
}
export interface RemoveChurchMemberOutput {
  ok: boolean;
}
/** The church itself removes a member. */
export function removeChurchMember(input: RemoveChurchMemberInput): Promise<RemoveChurchMemberOutput> {
  return api.delete<RemoveChurchMemberOutput>(`/api/public/app-church-board` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveContactInput {
  id: string;
}
export interface RemoveContactOutput {
  ok: true | "__unknown__";
}
/** A member takes someone off their own contact list. */
export function removeContact(input: RemoveContactInput): Promise<RemoveContactOutput> {
  return api.delete<RemoveContactOutput>(`/api/public/app-contacts` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as RemoveContactOutput);
}

export interface RemoveEventCommentInput {
  id: string;
}
export interface RemoveEventCommentOutput {
  ok: boolean;
}
export function removeEventComment(input: RemoveEventCommentInput): Promise<RemoveEventCommentOutput> {
  return api.delete<RemoveEventCommentOutput>(`/api/public/app-event-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveEventMediaInput {
  id: string;
  mediaId: string;
}
export interface RemoveEventMediaOutput {
  ok: boolean;
}
export function removeEventMedia(input: RemoveEventMediaInput): Promise<RemoveEventMediaOutput> {
  return api.delete<RemoveEventMediaOutput>(`/api/public/app-event-media` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveFreeCommentInput {
  id: string;
}
export interface RemoveFreeCommentOutput {
  ok: boolean;
}
export function removeFreeComment(input: RemoveFreeCommentInput): Promise<RemoveFreeCommentOutput> {
  return api.delete<RemoveFreeCommentOutput>(`/api/public/app-free-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveFriendInput {
  id: string;
}
export interface RemoveFriendOutput {
  ok: boolean;
}
export function removeFriend(input: RemoveFriendInput): Promise<RemoveFriendOutput> {
  return api.delete<RemoveFriendOutput>(`/api/public/app-friends` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveMyPhotoOutput {
  ok: boolean;
}
/** Takes the caller's profile picture off their profile. */
export function removeMyPhoto(): Promise<RemoveMyPhotoOutput> {
  return api.delete<RemoveMyPhotoOutput>(`/api/public/app-my-photo`);
}

export interface RemovePrayerCommentInput {
  id: string;
}
export interface RemovePrayerCommentOutput {
  ok: boolean;
}
export function removePrayerComment(input: RemovePrayerCommentInput): Promise<RemovePrayerCommentOutput> {
  return api.delete<RemovePrayerCommentOutput>(`/api/public/app-prayer-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveProfileEventInput {
  id: string;
}
export interface RemoveProfileEventOutput {
  ok: boolean;
}
export function removeProfileEvent(input: RemoveProfileEventInput): Promise<RemoveProfileEventOutput> {
  return api.delete<RemoveProfileEventOutput>(`/api/public/app-profile-events` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveShotInput {
  id: string;
}
export interface RemoveShotOutput {
  ok: boolean;
}
export function removeShot(input: RemoveShotInput): Promise<RemoveShotOutput> {
  return api.delete<RemoveShotOutput>(`/api/public/app-shots` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveShotCommentInput {
  id: string;
}
export interface RemoveShotCommentOutput {
  ok: boolean;
}
export function removeShotComment(input: RemoveShotCommentInput): Promise<RemoveShotCommentOutput> {
  return api.delete<RemoveShotCommentOutput>(`/api/public/app-shot-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ReportPostInput {
  kind:
    | "ministry"
    | "need"
    | "prayer"
    | "free"
    | "comment"
    | "freeComment"
    | "shot"
    | "shotComment"
    | "heartNote"
    | "prayerComment";
  id: string;
  reason: "unsafe" | "harassment" | "scam" | "spam" | "other";
  details: string;
}
export interface ReportPostOutput {
  trackingCode: string;
}
export function reportPost(input: ReportPostInput): Promise<ReportPostOutput> {
  return api.post<ReportPostOutput>(`/api/public/app-reports`, input);
}

export interface RequestToJoinChurchInput {
  churchId: string;
}
export interface RequestToJoinChurchOutput {
  membership: "pending" | "member" | "owner" | "__unknown__";
}
export function requestToJoinChurch(input: RequestToJoinChurchInput): Promise<RequestToJoinChurchOutput> {
  return api.post<RequestToJoinChurchOutput>(`/api/public/app-church`, input).then((data) => _knownEnums(data, {"props":{"membership":{"enum":["pending","member","owner"]}}}) as RequestToJoinChurchOutput);
}

export interface SendMessageInput {
  conversationId: string;
  body: string;
  photo?: string;
  video?: {
    uploadId: string;
    /**
     * @maxItems 3
     */
    frames?: string[];
  };
}
export interface SendMessageOutput {
  ok: boolean;
}
/** A message in a conversation the caller is part of: words, one photo, or one video already uploaded. */
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  return api.post<SendMessageOutput>(`/api/public/app-messages`, input);
}

export interface SendTeamMessageInput {
  topic: "contact" | "problem";
  message: string;
}
export interface SendTeamMessageOutput {
  trackingCode: string;
}
export function sendTeamMessage(input: SendTeamMessageInput): Promise<SendTeamMessageOutput> {
  return api.post<SendTeamMessageOutput>(`/api/public/app-team-messages`, input);
}

export interface SetAmenInput {
  id: string;
  on: boolean;
}
export interface SetAmenOutput {
  amens: number;
  amened: boolean;
  following: boolean;
  friend: "none" | "requested" | "incoming" | "friends" | "__unknown__";
  self: boolean;
}
export function setAmen(input: SetAmenInput): Promise<SetAmenOutput> {
  return api.post<SetAmenOutput>(`/api/public/app-people`, input).then((data) => _knownEnums(data, {"props":{"friend":{"enum":["none","requested","incoming","friends"]}}}) as SetAmenOutput);
}

export interface SetChurchMemberRoleInput {
  churchId: string;
  memberId: string;
  role: "member" | "moderator";
}
export interface SetChurchMemberRoleOutput {
  ok: boolean;
}
/** The church itself makes a member a moderator, or an ordinary member again. */
export function setChurchMemberRole(input: SetChurchMemberRoleInput): Promise<SetChurchMemberRoleOutput> {
  return api.patch<SetChurchMemberRoleOutput>(`/api/public/app-church-board`, input);
}

export interface SetEventAmenInput {
  id: string;
  on: boolean;
}
export interface SetEventAmenOutput {
  amens: number;
  amened: boolean;
}
export function setEventAmen(input: SetEventAmenInput): Promise<SetEventAmenOutput> {
  return api.post<SetEventAmenOutput>(`/api/public/app-event-amen`, input);
}

export interface SetFollowInput {
  id: string;
  on: boolean;
}
export interface SetFollowOutput {
  amens: number;
  amened: boolean;
  following: boolean;
  friend: "none" | "requested" | "incoming" | "friends" | "__unknown__";
  self: boolean;
}
export function setFollow(input: SetFollowInput): Promise<SetFollowOutput> {
  return api.patch<SetFollowOutput>(`/api/public/app-people`, input).then((data) => _knownEnums(data, {"props":{"friend":{"enum":["none","requested","incoming","friends"]}}}) as SetFollowOutput);
}

export interface SetFreeAmenInput {
  id: string;
  on: boolean;
}
export interface SetFreeAmenOutput {
  amens: number;
  amened: boolean;
}
export function setFreeAmen(input: SetFreeAmenInput): Promise<SetFreeAmenOutput> {
  return api.post<SetFreeAmenOutput>(`/api/public/app-free-amen`, input);
}

export interface SetFriendInput {
  id: string;
  want: boolean;
}
export interface SetFriendOutput {
  amens: number;
  amened: boolean;
  following: boolean;
  friend: "none" | "requested" | "incoming" | "friends" | "__unknown__";
  self: boolean;
}
export function setFriend(input: SetFriendInput): Promise<SetFriendOutput> {
  return api.patch<SetFriendOutput>(`/api/public/app-friends`, input).then((data) => _knownEnums(data, {"props":{"friend":{"enum":["none","requested","incoming","friends"]}}}) as SetFriendOutput);
}

export interface SetHomeChurchInput {
  churchId: string | null;
}
export interface SetHomeChurchOutput {
  church: {
    id: string;
    name: string;
    place: string;
  } | null;
}
/** The member chooses one listed church as their home church, or clears the choice. */
export function setHomeChurch(input: SetHomeChurchInput): Promise<SetHomeChurchOutput> {
  return api.put<SetHomeChurchOutput>(`/api/public/app-home-church`, input);
}

export interface SetMyPhotoInput {
  photo: string;
}
export interface SetMyPhotoOutput {
  photoUrl: string | null;
}
/** Replaces the caller's profile picture; the picture is checked before it is saved. */
export function setMyPhoto(input: SetMyPhotoInput): Promise<SetMyPhotoOutput> {
  return api.put<SetMyPhotoOutput>(`/api/public/app-my-photo`, input);
}

export interface SetPrayerPrayingInput {
  id: string;
  on: boolean;
}
export interface SetPrayerPrayingOutput {
  praying: number;
  prayed: boolean;
}
/** The member says they are praying for a prayer, or takes it back; blocks apply. */
export function setPrayerPraying(input: SetPrayerPrayingInput): Promise<SetPrayerPrayingOutput> {
  return api.post<SetPrayerPrayingOutput>(`/api/public/app-prayer-amen`, input);
}

export interface SetShotAmenInput {
  id: string;
  on: boolean;
}
export interface SetShotAmenOutput {
  amens: number;
  amened: boolean;
}
export function setShotAmen(input: SetShotAmenInput): Promise<SetShotAmenOutput> {
  return api.post<SetShotAmenOutput>(`/api/public/app-shot-amen`, input);
}

export interface StartChurchVideoInput {
  id: string;
  type: "video/mp4" | "video/quicktime";
}
export interface StartChurchVideoOutput {
  uploadUrl: string;
  uploadId: string;
}
export function startChurchVideo(input: StartChurchVideoInput): Promise<StartChurchVideoOutput> {
  return api.put<StartChurchVideoOutput>(`/api/public/app-church-media`, input);
}

export interface StartEventVideoInput {
  id: string;
  type: "video/mp4" | "video/quicktime";
}
export interface StartEventVideoOutput {
  uploadUrl: string;
  uploadId: string;
}
export function startEventVideo(input: StartEventVideoInput): Promise<StartEventVideoOutput> {
  return api.put<StartEventVideoOutput>(`/api/public/app-event-media`, input);
}

export interface StartMessageVideoInput {
  conversationId: string;
  type: "video/mp4" | "video/quicktime";
}
export interface StartMessageVideoOutput {
  uploadUrl: string;
  uploadId: string;
}
export function startMessageVideo(input: StartMessageVideoInput): Promise<StartMessageVideoOutput> {
  return api.put<StartMessageVideoOutput>(`/api/public/app-messages`, input);
}

export interface StartShotInput {
  type: "video/mp4" | "video/quicktime";
}
export interface StartShotOutput {
  uploadUrl: string;
  uploadId: string;
}
export function startShot(input: StartShotInput): Promise<StartShotOutput> {
  return api.put<StartShotOutput>(`/api/public/app-shots`, input);
}

export interface SubmitShotInput {
  uploadId: string;
  kind: "tour" | "concern";
  title: string;
  description?: string;
  city?: string;
  zip?: string;
  seconds: number;
  onHome?: boolean;
  /**
   * @maxItems 3
   */
  frames?: string[];
  cover?: string;
}
export interface SubmitShotOutput {
  id: string;
  kind: "tour" | "concern" | "__unknown__";
  title: string;
  description: string;
  place: string;
  author: string | null;
  seconds: number;
  coverUrl: string | null;
  videoUrl: string | null;
  mine: boolean;
  personId: string | null;
  waiting: boolean;
  postedAt: string;
  authorPhotoUrl: string | null;
  amens: number;
  amened: boolean;
  comments: number;
  onHome: boolean;
}
export function submitShot(input: SubmitShotInput): Promise<SubmitShotOutput> {
  return api.post<SubmitShotOutput>(`/api/public/app-shots`, input).then((data) => _knownEnums(data, {"props":{"kind":{"enum":["tour","concern"]}}}) as SubmitShotOutput);
}

export interface UnblockMemberInput {
  id: string;
}
export interface UnblockMemberOutput {
  ok: boolean;
}
export function unblockMember(input: UnblockMemberInput): Promise<UnblockMemberOutput> {
  return api.delete<UnblockMemberOutput>(`/api/public/app-blocks` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface UpdateChurchDetailsInput {
  name: string;
  description?: string;
  address?: string;
  city?: string;
  zip?: string;
  serviceTimes?: string;
  phone?: string;
  website?: string;
  id: string;
}
export interface UpdateChurchDetailsOutput {
  ok: boolean;
  located: boolean;
}
/** The church changes its name, description, address, service times, phone or website. */
export function updateChurchDetails(input: UpdateChurchDetailsInput): Promise<UpdateChurchDetailsOutput> {
  return api.put<UpdateChurchDetailsOutput>(`/api/public/app-church-edit`, input);
}

export interface UpdateChurchSectionsInput {
  churchId: string;
  boardPublic?: boolean;
  freePublic?: boolean;
}
export interface UpdateChurchSectionsOutput {
  boardPublic: boolean;
  freePublic: boolean;
}
/** The church chooses whether its Ministry Board and Free section are open to everyone. */
export function updateChurchSections(input: UpdateChurchSectionsInput): Promise<UpdateChurchSectionsOutput> {
  return api.patch<UpdateChurchSectionsOutput>(`/api/public/app-church`, input);
}

export interface UpdateContactInput {
  id: string;
  name?: string;
  profession?: string;
  /**
   * @maxItems 60
   */
  gifts?: string[];
  phone?: string;
  email?: string;
  notes?: string;
  photo?: string;
  removePhoto?: boolean;
}
export interface UpdateContactOutput {
  id: string;
  name: string;
  profession: string;
  gifts: string[];
  phone: string;
  email: string;
  notes: string;
  photoUrl: string | null;
}
/** A member changes one of their own contacts; only the fields sent change. */
export function updateContact(input: UpdateContactInput): Promise<UpdateContactOutput> {
  return api.patch<UpdateContactOutput>(`/api/public/app-contacts`, input);
}

export interface UpdateMeInput {
  name: string;
  city?: string;
  zip?: string;
}
export interface UpdateMeOutput {
  ok: boolean;
}
export function updateMe(input: UpdateMeInput): Promise<UpdateMeOutput> {
  return api.put<UpdateMeOutput>(`/api/public/app-me`, input);
}

export interface UpdateMyPostInput {
  kind: "ministry" | "need" | "prayer";
  id: string;
  title: string;
  description: string;
  city?: string;
  zip?: string;
}
export interface UpdateMyPostOutput {
  ok: boolean;
}
export function updateMyPost(input: UpdateMyPostInput): Promise<UpdateMyPostOutput> {
  return api.put<UpdateMyPostOutput>(`/api/public/app-my-posts`, input);
}
