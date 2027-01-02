import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** The round gold plus that starts a new post. */
export function AddButton({ label, onPress, size = 44 }: { label: string; onPress: () => void; size?: number }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
      style={{ width: size, height: size }}
    >
      <SymbolView
        {...symbolProps("plus")}
        size={24}
        tintColor={colors.primaryForeground}
        style={{ width: 24, height: 24 }}
      />
    </Pressable>
  );
}
