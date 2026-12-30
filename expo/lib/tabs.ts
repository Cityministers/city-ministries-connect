import type { Kind } from "@/lib/kinds";

/** The app's places, in order. Both tab layouts map over this list. */
export type Tab = {
  name: string;
  title: string;
  sf: { default: string; selected: string };
  md: string;
  /** Drawn with the app's own icon for this kind instead of a system symbol. */
  kind?: Kind;
};

export const tabs: Tab[] = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "map", title: "Map", sf: { default: "map", selected: "map.fill" }, md: "map" },
  { name: "needs", title: "Needs", sf: { default: "heart", selected: "heart.fill" }, md: "favorite", kind: "needs" },
  {
    name: "prayers",
    title: "Prayers",
    sf: { default: "hands.and.sparkles", selected: "hands.and.sparkles.fill" },
    md: "folded_hands",
    kind: "prayers",
  },
  {
    name: "churches",
    title: "Churches",
    sf: { default: "building.columns", selected: "building.columns.fill" },
    md: "church",
  },
];
