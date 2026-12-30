// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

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
}
export function getHome(): Promise<GetHomeOutput> {
  return api.get<GetHomeOutput>(`/api/public/app-home`);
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
