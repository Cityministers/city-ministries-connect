import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export type SectionPath = "/events" | "/free" | "/shots" | "/ministers";

/** One home section's title, then View, search and the round plus for starting that kind of post. */
export function SectionHeader({
  title,
  view,
  addLabel,
  onAdd,
}: {
  title: string;
  view: SectionPath;
  addLabel: string;
  onAdd: () => void;
}) {
  const colors = useThemeColors();
  return (
    <View className="gap-stack px-margin">
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        {title}
      </Text>
      <View className="flex-row items-center gap-stack">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View all ${title.toLowerCase()}`}
          onPress={() => router.push(view)}
          className="min-h-[44px] min-w-[64px] items-center justify-center rounded-control border border-border bg-card px-item active:opacity-80"
        >
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 16,
              lineHeight: 21,
              color: colors.foreground,
            }}
          >
            View
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Search ${title.toLowerCase()}`}
          onPress={() => router.push({ pathname: view, params: { focus: "search" } })}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control border border-border bg-card active:opacity-80"
        >
          <SymbolView
            {...symbolProps("magnifyingglass")}
            size={22}
            tintColor={colors.foreground}
            style={{ width: 22, height: 22 }}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={addLabel}
          onPress={onAdd}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
        >
          <SymbolView
            {...symbolProps("plus")}
            size={24}
            tintColor={colors.primaryForeground}
            style={{ width: 24, height: 24 }}
          />
        </Pressable>
      </View>
    </View>
  );
}
