import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { kinds, type Kind } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

/** The square dark badge with a white glyph, ringed in the kind's jewel tone — the map pin's own shape. */
export function KindBadge({ kind, size = 48 }: { kind: Kind; size?: number }) {
  const colors = useThemeColors();
  const k = kinds[kind];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        borderWidth: 2,
        borderColor: k.tone,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SymbolView
        name={k.symbol as never}
        size={Math.round(size * 0.5)}
        tintColor={colors.foreground}
      />
    </View>
  );
}
