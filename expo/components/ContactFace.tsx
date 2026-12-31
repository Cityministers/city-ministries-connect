import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A contact's photo as a square, or a plain person tile when there is none. */
export function ContactFace({ url, size }: { url: string | null; size: number }) {
  const colors = useThemeColors();
  const shape = { width: size, height: size, borderRadius: Math.round(size * 0.1) } as const;
  const icon = Math.round(size * 0.5);
  return url ? (
    <Image
      source={{ uri: url }}
      contentFit="cover"
      transition={150}
      accessibilityLabel=""
      style={{ ...shape, backgroundColor: colors.muted }}
    />
  ) : (
    <View className="items-center justify-center bg-muted" style={shape}>
      <SymbolView
        {...symbolProps("person")}
        size={icon}
        tintColor={colors.mutedForeground}
        style={{ width: icon, height: icon }}
      />
    </View>
  );
}
