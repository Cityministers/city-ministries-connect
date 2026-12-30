import { View } from "react-native";

import { wayIcon, wayTone } from "@/lib/ways";

/** A way to minister as the website draws it: a square of stained glass with its glyph in the same tone. */
export function WayBadge({
  id,
  tone,
  size = 72,
  ground,
}: {
  id: string;
  tone: string;
  size?: number;
  /** A solid ground for the square, where the page behind it is light (the opening pages). */
  ground?: string;
}) {
  const color = wayTone(tone);
  const Icon = wayIcon(id);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        borderWidth: 1,
        borderColor: ground ? `${color}99` : `${color}59`,
        backgroundColor: ground ?? `${color}1f`,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={Math.round(size * 0.5)} color={color} strokeWidth={2} />
    </View>
  );
}
