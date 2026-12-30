import {
  Accessibility,
  Baby,
  Bird,
  BookOpen,
  Building2,
  CalendarHeart,
  Car,
  Church,
  Coffee,
  Dog,
  Fish,
  Gamepad2,
  HandHeart,
  HandHelping,
  Heart,
  HelpCircle,
  Home,
  Mail,
  MessageCircle,
  Music,
  Palette,
  Scissors,
  Shirt,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  UtensilsCrossed,
  Wine,
  Wrench,
  type LucideIcon,
} from "lucide-react-native";
import type { GetHomeOutput } from "@/lib/api.gen";

export type Way = GetHomeOutput["ways"][number];

/** Match each website ministry identifier to its exact Lucide icon. */
export const wayIcons: Record<string, LucideIcon> = {
  "coffee-chat": Coffee,
  "volunteer-at-church": Church,
  "lend-a-book": BookOpen,
  "dine-out-in-public": UtensilsCrossed,
  "help-move-or-labor": Truck,
  "free-clothes": Shirt,
  "dine-in-dinner-host": Home,
  "clean-or-organize": Sparkles,
  "a-local-ride": Car,
  "blind-date": Heart,
  "babysit": Baby,
  "host-prayer-praise-event": Music,
  "game-nite-or-play-date": Gamepad2,
  "community-service": HandHeart,
  "host-small-group-meeting": Users,
  "fishing-or-camping": Fish,
  "reach-out-to-hurting": MessageCircle,
  "buy-or-give-food": ShoppingBag,
  "romantic-double-date": CalendarHeart,
  "pray-with-or-for-someone": HandHelping,
  "host-homeless-or-rehab-person": Building2,
  "intellectual-talks": Wine,
  "artistic-abilities": Palette,
  "help-injured-or-handicap": Accessibility,
  "write-an-inmate": Mail,
  "help-with-handyman-services": Wrench,
  "open-to-requests": HelpCircle,
  "free-haircuts": Scissors,
  "walk-your-dog": Dog,
  "feed-chickens": Bird,
};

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

export function wayIcon(id: string): LucideIcon {
  return wayIcons[id] ?? HelpCircle;
}

export function wayTone(tone: string): string {
  return tones[tone] ?? fallbackTone;
}
