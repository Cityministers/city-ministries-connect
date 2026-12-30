/** The app's places, in order. Both tab layouts map over this list. */
export type Tab = {
  name: string;
  title: string;
  sf: { default: string; selected: string };
  md: string;
};

export const tabs: Tab[] = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "map", title: "Map", sf: { default: "map", selected: "map.fill" }, md: "map" },
  { name: "needs", title: "Needs", sf: { default: "lifepreserver", selected: "lifepreserver.fill" }, md: "support" },
  {
    name: "prayers",
    title: "Prayers",
    sf: { default: "heart.text.square", selected: "heart.text.square.fill" },
    md: "favorite",
  },
  {
    name: "churches",
    title: "Churches",
    sf: { default: "building.columns", selected: "building.columns.fill" },
    md: "church",
  },
];
