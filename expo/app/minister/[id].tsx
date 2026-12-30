import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { MinisterFace } from "@/components/MinisterShelf";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { ministerName, useMinisters } from "@/lib/ministers";
import { useThemeColors } from "@/lib/theme";

/** One person and everything they offer; each row opens that ministry. */
export default function MinisterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const ministers = useMinisters();
  // A new post changes which ministry names a person, so any of theirs finds them.
  const person = ministers.people?.find(
    (entry) => entry.id === id || entry.offers.some((offer) => offer.id === id),
  );
  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 } as const;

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
      {person ? (
        <>
          <View className="items-center gap-stack">
            <MinisterFace url={person.photoUrl} size={120} />
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: fonts.display,
                fontSize: 30,
                lineHeight: 37,
                color: colors.foreground,
                textAlign: "center",
              }}
            >
              {ministerName(person)}
            </Text>
            {person.place ? (
              <Text style={{ ...line, color: colors.mutedForeground }}>{person.place}</Text>
            ) : null}
          </View>
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              lineHeight: 28,
              color: colors.foreground,
            }}
          >
            Offering
          </Text>
          <View className="gap-stack">
            {person.offers.map((offer) => (
              <Pressable
                key={offer.id}
                onPress={() =>
                  router.push({
                    pathname: "/post/[kind]/[id]",
                    params: { kind: "ministries", id: offer.id },
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={offer.title}
                className="min-h-[72px] flex-row items-center gap-item rounded-card bg-card px-inset py-item active:bg-secondary"
              >
                <KindBadge kind="ministries" iconId={offer.wayId} size={48} />
                <Text
                  className="flex-1"
                  style={{
                    fontFamily: fonts.bodyBold,
                    fontSize: 20,
                    lineHeight: 26,
                    color: colors.foreground,
                  }}
                >
                  {offer.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : ministers.status === "failed" ? (
        <View className="items-start gap-stack">
          <Text style={{ ...line, color: colors.foreground }}>
            We couldn't load this person. Check your connection and try again.
          </Text>
          <TextLink label="Try again" onPress={() => void ministers.reload()} />
        </View>
      ) : ministers.status === "ready" ? (
        <Text style={{ ...line, color: colors.mutedForeground }}>
          This person isn't offering anything right now.
        </Text>
      ) : (
        <View className="items-center gap-item" accessibilityLabel="Loading">
          <View className="h-[120px] w-[120px] rounded-full bg-muted" />
          <View className="h-[24px] w-1/2 rounded-control bg-muted" />
          <View className="h-[72px] self-stretch rounded-card bg-muted" />
          <View className="h-[72px] self-stretch rounded-card bg-muted" />
        </View>
      )}
    </ScrollView>
  );
}
