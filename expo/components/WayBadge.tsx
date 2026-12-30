import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { wayGlyph, wayTone } from "@/lib/ways";

/** A way to minister as the website draws it: a square of stained glass with its glyph in the same tone. */
export function WayBadge({ id, tone, size = 56 }: { id: string; tone: string; size?: number }) {
  const color = wayTone(tone);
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
      <SymbolView name={wayGlyph(id) as never} size={Math.round(size * 0.5)} tintColor={color} />
    </View>
  );
}
