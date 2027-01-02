import { FlatList, Pressable, Text, View } from "react-native";

import { Action, Note } from "@/components/Form";
import { WayBadge } from "@/components/WayBadge";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

// The form's own side padding, which the row reaches past so icons slide off the screen edge.
const SIDE = 20;

/**
 * The row of icons a need is filed under, swiped sideways. One must be chosen: the lists and the search
 * are organized by these same icons and titles.
 */
export function NeedIconPicker({
  chosen,
  onChoose,
  error,
}: {
  chosen: string | null;
  onChoose: (id: string) => void;
  error?: string;
}) {
  const colors = useThemeColors();
  const home = useHome();
  const ways = home.data?.ways ?? [];
  const picked = ways.find((way) => way.id === chosen);

  return (
    <View className="gap-stack">
      {ways.length === 0 && home.status === "failed" ? (
        <View className="gap-stack">
          <Note tone="plain">We couldn't load the icons. Check your connection and try again.</Note>
          <Action label="Try again" kind="quiet" onPress={home.retry} />
        </View>
      ) : ways.length === 0 ? (
        <View className="flex-row gap-stack" accessibilityLabel="Loading icons">
          {[0, 1, 2].map((i) => (
            <View key={i} className="h-[132px] w-[120px] rounded-control bg-muted" />
          ))}
        </View>
      ) : (
        <FlatList
          horizontal
          data={ways}
          keyExtractor={(way) => way.id}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          accessibilityRole="radiogroup"
          accessibilityLabel="Icon for this need"
          style={{ marginHorizontal: -SIDE }}
          contentContainerStyle={{ paddingHorizontal: SIDE, gap: 8 }}
          renderItem={({ item }) => {
            const on = item.id === chosen;
            return (
              <Pressable
                onPress={() => onChoose(item.id)}
                role="radio"
                aria-checked={on}
                accessibilityLabel={item.label}
                className="min-h-[132px] w-[120px] items-center gap-inline rounded-control px-inline py-stack active:opacity-70"
                style={{
                  borderWidth: 2,
                  borderColor: on ? colors.primary : colors.border,
                  backgroundColor: on ? colors.secondary : colors.card,
                }}
              >
                <WayBadge id={item.id} tone={item.tone} size={60} />
                <Text
                  numberOfLines={3}
                  style={{
                    fontFamily: on ? fonts.bodyBold : fonts.body,
                    fontSize: 14,
                    lineHeight: 18,
                    textAlign: "center",
                    color: colors.foreground,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
      )}
      {picked ? <Note tone="plain">Filed under: {picked.label}</Note> : null}
      <Note>
        Swipe and tap the icon closest to your need. Neighbors search and browse by these icons, so
        the right one helps the right person find you.
      </Note>
      {error ? <Note tone="error">{error}</Note> : null}
    </View>
  );
}
