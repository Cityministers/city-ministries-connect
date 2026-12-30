import { Church, Heart, HeartHandshake, Landmark } from "lucide-react-native";
import type { ComponentType } from "react";
import Svg, { Path } from "react-native-svg";

import type { Kind } from "@/lib/kinds";
import { wayIcons } from "@/lib/ways";

type IconProps = { size: number; color: string };
type Icon = ComponentType<IconProps & { strokeWidth?: number }>;

/** Praying hands, the mark for prayers everywhere in the app. */
function PrayingHands({ size, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 -960 960 960">
      <Path
        fill={color}
        d="M620-320v-109l-45-81q-7 5-11 13t-4 17v229L663-80h-93l-90-148v-252q0-31 15-57t41-43l-56-99q-20-38-17.5-80.5T495-832l68-68 276 324 41 496h-80l-39-464-203-238-6 6q-10 10-11.5 23t4.5 25l155 278v130h-80Zm-360 0v-130l155-278q6-12 4.5-25T408-776l-6-6-203 238-39 464H80l41-496 276-324 68 68q30 30 32.5 72.5T480-679l-56 99q26 17 41 43t15 57v252L390-80h-93l103-171v-229q0-9-4-17t-11-13l-45 81v109h-80Z"
      />
    </Svg>
  );
}

/** A line icon from the same paths the website draws (src/lib/church-icons.ts). */
function lineIcon(paths: string[]): Icon {
  return function LineIcon({ size, color, strokeWidth = 2 }) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {paths.map((d) => (
          <Path
            key={d}
            d={d}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </Svg>
    );
  };
}

/** The icon each church chose for its pin on the website. */
const churchIcons: Record<string, Icon> = {
  chapel: Church,
  cross: lineIcon(["M12 3v18", "M7 9h10"]),
  hall: Landmark,
  orthodox: lineIcon(["M12 2v20", "M9 5h6", "M6 10h12", "M8 17l8-3"]),
  dome: lineIcon([
    "M12 2v2",
    "M12 4c-2.5 1.8-3.5 3.6-3.5 5.2C8.5 11 10 12 12 12s3.5-1 3.5-2.8C15.5 7.6 14.5 5.8 12 4z",
    "M9 12v9",
    "M15 12v9",
    "M5 21V15l4-2",
    "M19 21v-6l-4-2",
    "M3 21h18",
  ]),
  cathedral: lineIcon([
    "M12 2v4",
    "M10 4h4",
    "M12 6l4 4v11H8V10z",
    "M12 14.5h.01",
    "M5 21V11l3-2",
    "M19 21V11l-3-2",
    "M3 21h18",
  ]),
};

/**
 * The one icon for a post, matching the website: a ministry started from the list shows that ministry's own icon
 * (a custom one shows the clasped-hands heart), a church shows the icon it chose, a need shows the icon it was filed under (a heart when it has none) and a
 * prayer shows praying hands. `iconId` is the ministry's or the church's own icon.
 */
export function KindIcon({
  kind,
  iconId,
  size,
  color,
}: IconProps & { kind: Kind; iconId?: string | null }) {
  if (kind === "prayers") return <PrayingHands size={size} color={color} />;
  const own = iconId
    ? kind === "churches"
      ? churchIcons[iconId]
      : kind === "ministries" || kind === "needs"
        ? wayIcons[iconId]
        : undefined
    : undefined;
  const Icon: Icon =
    own ?? (kind === "needs" ? Heart : kind === "churches" ? Church : HeartHandshake);
  return <Icon size={size} color={color} strokeWidth={2.25} />;
}
