import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

export type SectionPath = "/events" | "/free" | "/shots" | "/ministers";

/** One home section's title with View all at its end; searching and adding happen on the full list. */
export function SectionHeader({ title, view }: { title: string; view: SectionPath }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-item px-margin">
      <Text
        accessibilityRole="header"
        className="flex-1"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View all ${title.toLowerCase()}`}
        onPress={() => router.push(view)}
        className="min-h-[44px] shrink-0 items-center justify-center rounded-control border border-border bg-card px-item active:opacity-80"
      >
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 16,
            lineHeight: 21,
            color: colors.foreground,
          }}
        >
          View all
        </Text>
      </Pressable>
    </View>
  );
}
