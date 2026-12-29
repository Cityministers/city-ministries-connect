import type { ListMinistriesOutput } from "@/lib/api.gen";

export type Kind = "ministries" | "needs" | "prayers" | "churches";
export type Post = ListMinistriesOutput["posts"][number];

type SymbolName = { ios: string; android: string; web: string };

/** One jewel tone and one glyph per kind of thing, the same language as the website's map pins. */
export const kinds: Record<
  Kind,
  { title: string; one: string; tone: string; symbol: SymbolName; selected: string; empty: string }
> = {
  ministries: {
    title: "Ministries",
    one: "Ministry",
    tone: "#3fb68b",
    symbol: { ios: "hands.sparkles", android: "volunteer_activism", web: "volunteer_activism" },
    selected: "hands.sparkles.fill",
    empty: "Ministries neighbors offer will appear here.",
  },
  needs: {
    title: "Needs",
    one: "Need",
    tone: "#9a7be8",
    symbol: { ios: "lifepreserver", android: "support", web: "support" },
    selected: "lifepreserver.fill",
    empty: "Needs neighbors post will appear here.",
  },
  prayers: {
    title: "Prayers",
    one: "Prayer",
    tone: "#5a9cf0",
    symbol: { ios: "heart.text.square", android: "favorite", web: "favorite" },
    selected: "heart.text.square.fill",
    empty: "Prayer requests will appear here.",
  },
  churches: {
    title: "Churches",
    one: "Church",
    tone: "#e8c45c",
    symbol: { ios: "building.columns", android: "church", web: "church" },
    selected: "building.columns.fill",
    empty: "Churches on City Ministers will appear here.",
  },
};

export const tabOrder: Kind[] = ["ministries", "needs", "prayers", "churches"];
export const tabRoute: Record<Kind, string> = {
  ministries: "index",
  needs: "needs",
  prayers: "prayers",
  churches: "churches",
};

export const fonts = {
  display: "Fraunces_600SemiBold",
  body: "Karla_400Regular",
  bodyBold: "Karla_600SemiBold",
  bodyItalic: "Karla_400Regular_Italic",
} as const;
