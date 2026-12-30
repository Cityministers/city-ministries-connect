import { View } from "react-native";

import { wayIcon, wayTone } from "@/lib/ways";

/** A way to minister as the website draws it: a square of stained glass with its glyph in the same tone. */
export function WayBadge({ id, tone, size = 72 }: { id: string; tone: string; size?: number }) {
  const color = wayTone(tone);
  const Icon = wayIcon(id);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        borderWidth: 1,
        borderColor: `${color}59`,
        backgroundColor: `${color}1f`,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={Math.round(size * 0.5)} color={color} strokeWidth={2} />
    </View>
  );
}
