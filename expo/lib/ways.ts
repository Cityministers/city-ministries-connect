import type { GetHomeOutput } from "@/lib/api.gen";

export type Way = GetHomeOutput["ways"][number];

type SymbolName = { ios: string; android: string; web: string };

const sym = (ios: string, material: string): SymbolName => ({ ios, android: material, web: material });

/** The glyph for each way to minister; a way the site adds later gets the sparkle until the app learns it. */
const glyphs: Record<string, SymbolName> = {
  "coffee-chat": sym("cup.and.saucer", "local_cafe"),
  "volunteer-at-church": sym("building.columns", "church"),
  "lend-a-book": sym("book", "menu_book"),
  "dine-out-in-public": sym("fork.knife", "restaurant"),
  "help-move-or-labor": sym("shippingbox", "local_shipping"),
  "free-clothes": sym("tshirt", "checkroom"),
  "dine-in-dinner-host": sym("house", "home"),
  "clean-or-organize": sym("sparkles", "cleaning_services"),
  "a-local-ride": sym("car", "directions_car"),
  "blind-date": sym("heart", "favorite"),
  babysit: sym("figure.and.child.holdinghands", "child_care"),
  "host-prayer-praise-event": sym("music.note", "music_note"),
  "game-nite-or-play-date": sym("gamecontroller", "sports_esports"),
  "community-service": sym("person.2", "diversity_3"),
  "host-small-group-meeting": sym("person.3", "groups"),
  "fishing-or-camping": sym("fish", "camping"),
  "reach-out-to-hurting": sym("bubble.left", "chat_bubble"),
  "buy-or-give-food": sym("bag", "shopping_bag"),
  "romantic-double-date": sym("calendar", "event"),
  "pray-with-or-for-someone": sym("hands.sparkles", "volunteer_activism"),
  "host-homeless-or-rehab-person": sym("bed.double", "hotel"),
  "intellectual-talks": sym("wineglass", "wine_bar"),
  "artistic-abilities": sym("paintpalette", "palette"),
  "help-injured-or-handicap": sym("figure.roll", "accessible"),
  "write-an-inmate": sym("envelope", "mail"),
  "help-with-handyman-services": sym("wrench.adjustable", "build"),
  "open-to-requests": sym("questionmark.circle", "help"),
  "free-haircuts": sym("scissors", "content_cut"),
  "walk-your-dog": sym("dog", "pets"),
  "feed-chickens": sym("bird", "egg"),
};

const fallbackGlyph = sym("sparkles", "auto_awesome");

/** The website's stained-glass tones, by name. */
const tones: Record<string, string> = {
  rose: "#ee6476",
  blue: "#7aabfc",
  cyan: "#00b0d6",
  pink: "#f0447e",
  orange: "#ec9845",
  amber: "#e6b14e",
  purple: "#c29fff",
  emerald: "#3fbe90",
  indigo: "#adaafb",
};

const fallbackTone = "#e8c45c";

export function wayGlyph(id: string): SymbolName {
  return glyphs[id] ?? fallbackGlyph;
}

export function wayTone(tone: string): string {
  return tones[tone] ?? fallbackTone;
}
