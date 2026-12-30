import { useLocalSearchParams } from "expo-router";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KindBadge } from "@/components/KindBadge";
import { findChurch, useFeed } from "@/lib/feed";
import { fonts, kinds } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

function Fact({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  const colors = useThemeColors();
  const body = (
    <View className="min-h-[44px] justify-center py-stack">
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 13,
          lineHeight: 18,
          color: colors.mutedForeground,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 17,
          lineHeight: 22,
          color: onPress ? colors.primary : colors.foreground,
        }}
      >
        {value}
      </Text>
    </View>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}`}
      className="active:opacity-70"
    >
      {body}
    </Pressable>
  ) : (
    body
  );
}

export default function ChurchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const feed = useFeed("churches");
  const church = findChurch(id) ?? feed.data?.churches.find((c) => c.id === id);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        padding: 20,
        paddingBottom: insets.bottom + 32,
        gap: 16,
      }}
    >
      {church ? (
        <>
          <View className="flex-row items-center gap-item">
            <KindBadge kind="churches" iconId={church.iconId} size={56} />
            <Text
              className="flex-1"
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 13,
                lineHeight: 18,
                color: kinds.churches.tone,
              }}
            >
              Church
            </Text>
          </View>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 28,
              lineHeight: 34,
              color: colors.foreground,
            }}
          >
            {church.name}
          </Text>
          {church.description ? (
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 17,
                lineHeight: 24,
                color: colors.foreground,
              }}
            >
              {church.description}
            </Text>
          ) : null}
          <View>
            {church.serviceTimes ? <Fact label="Services" value={church.serviceTimes} /> : null}
            {church.address || church.place ? (
              <Fact
                label="Address"
                value={church.address ?? church.place}
                onPress={() =>
                  void Linking.openURL(
                    `https://maps.apple.com/?q=${encodeURIComponent(church.address ?? `${church.name} ${church.place}`)}`,
                  )
                }
              />
            ) : null}
            {church.phone ? (
              <Fact
                label="Phone"
                value={church.phone}
                onPress={() => void Linking.openURL(`tel:${church.phone}`)}
              />
            ) : null}
            {church.website ? (
              <Fact
                label="Website"
                value={church.website.replace(/^https?:\/\//, "")}
                onPress={() =>
                  void Linking.openURL(
                    /^https?:\/\//.test(church.website ?? "")
                      ? (church.website ?? "")
                      : `https://${church.website}`,
                  )
                }
              />
            ) : null}
          </View>
        </>
      ) : (
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 17,
            lineHeight: 22,
            color: colors.mutedForeground,
          }}
        >
          {feed.status === "loading"
            ? "Loading…"
            : feed.status === "failed"
              ? "We couldn't load this church. Go back and try again."
              : "This church is no longer listed."}
        </Text>
      )}
    </ScrollView>
  );
}
