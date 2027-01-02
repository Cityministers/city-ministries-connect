import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { EventShelf } from "@/components/EventShelf";
import { FreeShelf } from "@/components/FreeShelf";
import { HomeMap } from "@/components/HomeMap";
import { TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { KindIcon } from "@/components/KindIcon";
import { MinisterShelf } from "@/components/MinisterShelf";
import { SearchField } from "@/components/SearchField";
import { ShotShelf } from "@/components/ShotShelf";
import { useHomeChurch } from "@/lib/home-church";
import { useChurchSearch, zipIn } from "@/lib/home-search";
import { fonts, kinds, type Kind } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useNotices } from "@/lib/notices";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const posting: { kind: "ministry" | "need" | "prayer"; feed: Kind; label: string }[] = [
  { kind: "ministry", feed: "ministries", label: "Start Ministering" },
  { kind: "need", feed: "needs", label: "Post a Need" },
  { kind: "prayer", feed: "prayers", label: "Post a Prayer" },
];

/** Churches listed under the home page's search before it asks for a few more letters. */
const CHURCHES_SHOWN = 5;
const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 23 } as const;

export default function HomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const clearance = useTabBarClearance();
  const notices = useNotices();
  const [text, setText] = useState("");
  // The page follows the typing a moment behind, so each keystroke is not its own request.
  const [q, setQ] = useState("");
  useEffect(() => {
    const next = text.trim();
    if (next.length < 2) {
      setQ("");
      return;
    }
    const timer = setTimeout(() => setQ(next), 350);
    return () => clearTimeout(timer);
  }, [text]);
  // A ZIP code narrows everything below to that area; anything typed also looks for churches.
  const zip = zipIn(q);
  const search = useChurchSearch(q);
  const homeChurch = useHomeChurch();
  const more = (search.churches?.length ?? 0) - CHURCHES_SHOWN;

  const header = (
    <View>
      <View className="flex-row items-center gap-stack pl-margin pr-item">
        <View className="flex-1 flex-row items-center" accessibilityRole="header">
          {/* The icon's pin sits in the middle of a wide dark field; the frame shows it closer so it reads. */}
          <View
            className="items-center justify-center overflow-hidden"
            style={{ width: 64, height: 64, borderRadius: 14 }}
          >
            <Image
              source={require("../../assets/icon.png")}
              contentFit="cover"
              accessibilityLabel="City Ministers"
              style={{ width: 108, height: 108 }}
            />
          </View>
        </View>
        <Pressable
          onPress={() =>
            router.push(
              homeChurch.church
                ? { pathname: "/church/[id]", params: { id: homeChurch.church.id } }
                : "/home-church",
            )
          }
          accessibilityRole="button"
          accessibilityLabel={
            homeChurch.church ? `My home church, ${homeChurch.church.name}` : "Connect my home church"
          }
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full active:bg-secondary"
        >
          <SymbolView
            // Remounted when it fills: the filled icon set is only fetched when an icon first appears.
            key={homeChurch.church ? "on" : "off"}
            {...symbolProps(homeChurch.church ? "house.fill" : "house")}
            size={26}
            tintColor={homeChurch.church ? colors.primary : colors.foreground}
            style={{ width: 26, height: 26 }}
          />
        </Pressable>
        <Pressable
          onPress={() => router.push("/notifications")}
          accessibilityRole="button"
          accessibilityLabel={
            notices.unread > 0 ? `Notifications, ${notices.unread} new` : "Notifications"
          }
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full active:bg-secondary"
        >
          <SymbolView
            {...symbolProps("bell")}
            size={26}
            tintColor={colors.foreground}
            style={{ width: 26, height: 26 }}
          />
          {notices.unread > 0 ? (
            <View
              className="absolute right-[9px] top-[9px] h-[12px] w-[12px] rounded-full bg-primary"
              style={{ borderWidth: 2, borderColor: colors.background }}
            />
          ) : null}
        </Pressable>
        <Pressable
          onPress={() => router.push("/menu")}
          accessibilityRole="button"
          accessibilityLabel="Menu"
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full active:bg-secondary"
        >
          <SymbolView
            {...symbolProps("line.3.horizontal")}
            size={28}
            tintColor={colors.foreground}
            style={{ width: 28, height: 28 }}
          />
        </Pressable>
      </View>

      <View className="gap-item px-margin pt-stack">
        <SearchField
          value={text}
          onChange={setText}
          placeholder="Church name or ZIP code"
          label="Search by church name or ZIP code"
        />
        {zip ? (
          <Text
            accessibilityLiveRegion="polite"
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 17,
              lineHeight: 22,
              color: colors.primary,
            }}
          >
            Showing what's near {zip}
          </Text>
        ) : null}
      </View>

      {q ? (
        <View className="pt-item">
          <Text
            className="px-margin pb-stack"
            accessibilityRole="header"
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              lineHeight: 28,
              color: colors.foreground,
            }}
          >
            Churches
          </Text>
          {search.failed ? (
            <View className="items-start gap-stack px-margin">
              <Text style={{ ...line, color: colors.foreground }}>
                We couldn't search churches. Check your connection and try again.
              </Text>
              <TextLink label="Try again" onPress={search.retry} />
            </View>
          ) : !search.churches ? (
            <View className="gap-item px-margin" accessibilityLabel="Searching churches">
              {[0, 1].map((i) => (
                <View key={i} className="flex-row items-center gap-item py-stack">
                  <View className="h-[48px] w-[48px] rounded-control bg-muted" />
                  <View className="h-[16px] w-2/3 rounded-control bg-muted" />
                </View>
              ))}
            </View>
          ) : search.churches.length === 0 ? (
            <Text className="px-margin" style={{ ...line, color: colors.mutedForeground }}>
              {zip ? `No church is registered near ${zip} yet.` : `No church matches “${q}”.`}
            </Text>
          ) : (
            <>
              {search.churches.slice(0, CHURCHES_SHOWN).map((church) => (
                <Pressable
                  key={church.id}
                  onPress={() =>
                    router.push({ pathname: "/church/[id]", params: { id: church.id } })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${church.name}. ${church.place}`}
                  className="min-h-[72px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
                >
                  <KindBadge kind="churches" iconId={church.iconId} />
                  <View className="flex-1 gap-inline">
                    <Text
                      numberOfLines={2}
                      style={{
                        fontFamily: fonts.bodyBold,
                        fontSize: 20,
                        lineHeight: 26,
                        color: colors.foreground,
                      }}
                    >
                      {church.name}
                    </Text>
                    {church.place ? (
                      <Text
                        style={{
                          ...line,
                          fontSize: 15,
                          lineHeight: 20,
                          color: kinds.churches.tone,
                        }}
                      >
                        {church.place}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
              {more > 0 ? (
                <Text
                  className="px-margin pt-stack"
                  style={{ ...line, color: colors.mutedForeground }}
                >
                  {more} more match. Type a little more to narrow them down.
                </Text>
              ) : null}
            </>
          )}
        </View>
      ) : null}

      <ShotShelf zip={zip} />

      <EventShelf zip={zip} />

      <FreeShelf zip={zip} />

      <MinisterShelf zip={zip} />

      <HomeMap zip={zip} />

      <View className="mt-group gap-item px-margin">
        <Text
          style={{
            fontFamily: fonts.display,
            fontSize: 22,
            lineHeight: 28,
            color: colors.foreground,
          }}
        >
          Create a post
        </Text>
        {posting.map((item) => (
          <Pressable
            key={item.kind}
            onPress={() => router.push({ pathname: "/new/[kind]", params: { kind: item.kind } })}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            className="min-h-[64px] flex-row items-center gap-item rounded-control px-inset py-item active:opacity-80"
            style={{
              backgroundColor: `${kinds[item.feed].tone}26`,
              borderWidth: 1,
              borderColor: `${kinds[item.feed].tone}73`,
            }}
          >
            <KindIcon kind={item.feed} size={28} color={kinds[item.feed].tone} />
            <Text
              className="flex-1"
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 20,
                lineHeight: 26,
                color: colors.foreground,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readable,
          paddingTop: Platform.OS === "ios" ? 16 : insets.top + 16,
          paddingBottom: Platform.OS === "web" ? clearance : 16,
        }}
      >
        {header}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
