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

export interface BlockMemberInput {
  kind: "ministry" | "need" | "prayer";
  id: string;
}
export interface BlockMemberOutput {
  id: string;
}
export function blockMember(input: BlockMemberInput): Promise<BlockMemberOutput> {
  return api.post<BlockMemberOutput>(`/api/public/app-blocks`, input);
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

export interface CreateMinistryInput {
  title: string;
  description: string;
  city?: string;
  zip?: string;
  wayId?: string;
  verseRef?: string;
  verseText?: string;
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
}
export interface CreatePrayerOutput {
  id: string;
  pending: boolean;
}
export function createPrayer(input: CreatePrayerInput): Promise<CreatePrayerOutput> {
  return api.post<CreatePrayerOutput>(`/api/public/app-prayers`, input);
}

export interface DeleteMyAccountOutput {
  ok: boolean;
}
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/app-me`);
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

export interface GetMeOutput {
  id: string;
  email: string;
  emailConfirmed: boolean;
  name: string;
  city: string;
  zip: string;
  onboarded: boolean;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/app-me`);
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
  by?: "any" | "zip" | "city" | "name" | "church";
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

export interface ListNeedsInput {
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church";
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

export interface ListPrayersInput {
  q?: string;
  by?: "any" | "zip" | "city" | "name" | "church";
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
  }[];
}
export function listPrayers(input: ListPrayersInput = {}): Promise<ListPrayersOutput> {
  return api.get<ListPrayersOutput>(`/api/public/app-prayers` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface MarkNotificationsReadOutput {
  ok: boolean;
}
export function markNotificationsRead(): Promise<MarkNotificationsReadOutput> {
  return api.post<MarkNotificationsReadOutput>(`/api/public/app-notifications`);
}

export interface ReportPostInput {
  kind: "ministry" | "need" | "prayer";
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

export interface UnblockMemberInput {
  id: string;
}
export interface UnblockMemberOutput {
  ok: boolean;
}
export function unblockMember(input: UnblockMemberInput): Promise<UnblockMemberOutput> {
  return api.delete<UnblockMemberOutput>(`/api/public/app-blocks` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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
  kind: "ministry" | "need";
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
