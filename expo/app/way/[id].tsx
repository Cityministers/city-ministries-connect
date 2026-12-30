import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CautionNote } from "@/components/CautionNote";
import { Action } from "@/components/Form";
import { WayBadge } from "@/components/WayBadge";
import { findWay, useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import { wayTone } from "@/lib/ways";

export default function WayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // Opened from a link, the home screen has not been read yet: read it, then find the way.
  const home = useHome();
  const way = findWay(id) ?? home.data?.ways.find((w) => w.id === id);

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
      {way ? (
        <>
          <WayBadge id={way.id} tone={way.tone} size={72} />
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 28,
              lineHeight: 34,
              color: colors.foreground,
            }}
          >
            {way.label}
          </Text>
          {way.tagline ? (
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 17,
                lineHeight: 24,
                color: wayTone(way.tone),
              }}
            >
              {way.tagline}
            </Text>
          ) : null}
          <CautionNote paragraphs={way.caution ?? []} />
          <Action
            label="Offer this ministry"
            onPress={() =>
              router.push({ pathname: "/new/[kind]", params: { kind: "ministry", way: way.id } })
            }
          />
          {way.reflection.map((paragraph) => (
            <Text
              key={paragraph.slice(0, 32)}
              style={{
                fontFamily: fonts.body,
                fontSize: 17,
                lineHeight: 26,
                color: colors.foreground,
              }}
            >
              {paragraph}
            </Text>
          ))}
          {way.scriptures.length > 0 ? (
            <View className="mt-inset gap-inset">
              {way.scriptures.map((s) => (
                <View key={s.reference} className="gap-inline">
                  <Text
                    style={{
                      fontFamily: fonts.bodyItalic,
                      fontSize: 17,
                      lineHeight: 26,
                      color: colors.foreground,
                    }}
                  >
                    {`“${s.text}”`}
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.bodyBold,
                      fontSize: 13,
                      lineHeight: 18,
                      color: colors.primary,
                    }}
                  >
                    {s.reference}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : home.status === "failed" ? (
        <Text
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.foreground }}
        >
          We couldn't load this page. Check your connection and go back to try again.
        </Text>
      ) : (
        <View className="gap-item" accessibilityLabel="Loading">
          <View className="h-[72px] w-[72px] rounded-control bg-muted" />
          <View className="h-[28px] w-2/3 rounded-control bg-muted" />
          <View className="h-[16px] w-full rounded-control bg-muted" />
          <View className="h-[16px] w-5/6 rounded-control bg-muted" />
        </View>
      )}
    </ScrollView>
  );
}
