// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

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
    lat: number | null;
    lng: number | null;
  }[];
}
export function listChurches(): Promise<ListChurchesOutput> {
  return api.get<ListChurchesOutput>(`/api/public/app-churches`);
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
  }[];
}
export function listMinistries(): Promise<ListMinistriesOutput> {
  return api.get<ListMinistriesOutput>(`/api/public/app-ministries`);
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
  }[];
}
export function listNeeds(): Promise<ListNeedsOutput> {
  return api.get<ListNeedsOutput>(`/api/public/app-needs`);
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
  }[];
}
export function listPrayers(): Promise<ListPrayersOutput> {
  return api.get<ListPrayersOutput>(`/api/public/app-prayers`);
}
