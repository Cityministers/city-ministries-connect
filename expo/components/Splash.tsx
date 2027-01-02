import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState, type ReactNode } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "@/components/Form";
import { WayBadge } from "@/components/WayBadge";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const fresco = require("../assets/splash-fresco.jpg");
// The ways page is an ochre fresco wall, like the first page's; the last page is the same wall in the dark. The wall and the painting are
// two pictures: the bare wall covers any screen shape, and the painting's edges fade to nothing
// over it, so the hands can be sized to the room they have without a seam, a stretch or a crop.
const plaster = require("../assets/splash-plaster.jpg");
const washing = require("../assets/splash-washing.webp");
// Where the hands, bowl and towel sit in the square painting: centred a little below the middle,
// about 0.44 of its height and 0.46 of its width.
const PAINTING = { centre: 0.53, tall: 0.44, wide: 0.46 } as const;

/** The painting's side: as large as lets the whole group fit the room it has, on any screen. */
function paintingSide(room: number, screenWidth: number): number {
  return Math.min(room / PAINTING.tall, screenWidth / PAINTING.wide);
}
// The fresco's own shape (852 x 1846): its painted title is the page's title.
const FRESCO_RATIO = 852 / 1846;

const HEADLINE = "Ministry happens on your street.";

// Once per launch: after a choice is made the opening page stays away until the app is opened again.
let answered = false;

/** The opening pages' main button: dark ink on the plaster wall. */
function InkButton({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="min-h-[56px] items-center justify-center rounded-control px-inset active:opacity-80"
      style={{ backgroundColor: colors.parchmentInk }}
    >
      <Text
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 18,
          lineHeight: 24,
          color: colors.parchment,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * The opening pages: the fresco, then the ways to minister, then what City Ministers is with the choice between creating
 * an account, registering a church, signing in and looking around. Members who are already signed in go straight to the app.
 */
export function SplashGate({ children }: { children: ReactNode }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { session, loading } = useSession();
  const pathname = usePathname();
  // Only an ordinary launch opens on the fresco; a link straight to a page goes to that page.
  const [eligible] = useState(() => !answered && pathname === "/");
  const [gone, setGone] = useState(false);
  // The fresco first, then the ways to minister, then the page that says what City Ministers is, then the account pages.
  const [page, setPage] = useState<"fresco" | "ways" | "about">("fresco");
  const home = useHome();
  const [room, setRoom] = useState(0);

  const opening = eligible && !gone && (loading || !session);
  const showing = opening && pathname === "/";

  function leave(to?: "/sign-up" | "/sign-in" | "church") {
    answered = true;
    setGone(true);
    if (to === "church")
      router.push({ pathname: "/sign-up", params: { next: "/new-church", church: "1" } });
    else if (to) router.push({ pathname: to, params: { next: "/" } });
  }

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{ flex: 1 }}
        pointerEvents={showing ? "none" : "auto"}
        accessibilityElementsHidden={showing}
        importantForAccessibility={showing ? "no-hide-descendants" : "auto"}
        aria-hidden={showing}
      >
        {children}
      </View>
      {showing && page === "fresco" ? (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
          className="items-center"
        >
          <Image
            source={fresco}
            contentFit="cover"
            contentPosition="top"
            accessibilityLabel="City Ministers. Finishing the race well, for the joy set before us."
            style={{ height: "100%", width: Math.min(width, height * FRESCO_RATIO * 1.3) }}
          />
          {loading ? null : (
            <LinearGradient
              colors={[`${colors.background}00`, `${colors.background}D9`, colors.background]}
              locations={[0, 0.5, 1]}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                paddingTop: 96,
                paddingHorizontal: 20,
                paddingBottom: insets.bottom + 24,
              }}
            >
              <View className="w-full max-w-[440px] self-center">
                <Action label="Continue" onPress={() => setPage("ways")} />
              </View>
            </LinearGradient>
          )}
        </View>
      ) : null}
      {opening && page === "ways" ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.plaster, display: showing ? "flex" : "none" },
          ]}
        >
          <StatusBar style="dark" />
          <Image
            source={plaster}
            contentFit="cover"
            accessible={false}
            style={StyleSheet.absoluteFill}
          />
          <FlatList
            style={{ flex: 1 }}
            data={home.data?.ways ?? []}
            keyExtractor={(way) => way.id}
            contentContainerStyle={{ ...readable, paddingTop: insets.top + 24, paddingBottom: 16 }}
            ListHeaderComponent={
              <Text
                accessibilityRole="header"
                className="px-margin pb-item"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{
                  fontFamily: fonts.display,
                  fontSize: 28,
                  lineHeight: 34,
                  color: colors.parchmentInk,
                }}
              >
                Ways to minister
              </Text>
            }
            ListEmptyComponent={
              home.status === "failed" ? (
                <View className="items-start gap-item px-margin pt-stack">
                  <Text
                    style={{
                      fontFamily: fonts.body,
                      fontSize: 18,
                      lineHeight: 26,
                      color: colors.parchmentInk,
                    }}
                  >
                    We couldn't load the ways to minister. Check your connection and try again.
                  </Text>
                  <Pressable
                    onPress={home.retry}
                    accessibilityRole="button"
                    className="min-h-[48px] items-center justify-center rounded-control px-margin active:opacity-70"
                    style={{ borderWidth: 2, borderColor: colors.parchmentInk }}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodyBold,
                        fontSize: 17,
                        lineHeight: 22,
                        color: colors.parchmentInk,
                      }}
                    >
                      Try again
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View className="gap-item px-margin" accessibilityLabel="Loading">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <View key={i} className="flex-row items-center gap-item py-stack">
                      <View
                        className="h-[72px] w-[72px] rounded-control"
                        style={{ backgroundColor: `${colors.parchmentInk}33` }}
                      />
                      <View className="flex-1 gap-stack">
                        <View
                          className="h-[16px] w-1/2 rounded-control"
                          style={{ backgroundColor: `${colors.parchmentInk}33` }}
                        />
                        <View
                          className="h-[12px] w-5/6 rounded-control"
                          style={{ backgroundColor: `${colors.parchmentInk}26` }}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )
            }
            ItemSeparatorComponent={() => <View className="h-[12px]" />}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push({ pathname: "/way/[id]", params: { id: item.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}. ${item.tagline}`}
                accessibilityHint="Learn what this ministry means"
                className="min-h-[96px] flex-row items-center gap-item mx-margin px-inset py-item rounded-card active:opacity-70"
                style={{
                  backgroundColor: `${colors.parchment}B3`,
                  borderWidth: 1,
                  borderColor: `${colors.parchmentInk}40`,
                }}
              >
                <WayBadge id={item.id} tone={item.tone} ground={colors.parchmentInk} />
                <View className="flex-1 gap-inline">
                  <Text
                    style={{
                      fontFamily: fonts.bodyBold,
                      fontSize: 22,
                      lineHeight: 28,
                      color: colors.parchmentInk,
                    }}
                  >
                    {item.label}
                  </Text>
                  {item.tagline ? (
                    <Text
                      style={{
                        fontFamily: fonts.body,
                        fontSize: 17,
                        lineHeight: 22,
                        color: colors.parchmentInk,
                      }}
                    >
                      {item.tagline}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            )}
          />
          <View style={{ paddingTop: 8, paddingHorizontal: 20, paddingBottom: insets.bottom + 16 }}>
            <View className="w-full max-w-[440px] self-center">
              <InkButton label="Continue" onPress={() => setPage("about")} />
            </View>
          </View>
        </View>
      ) : null}
      {showing && page === "about" ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
          <StatusBar style="light" />
          <Image
            source={plaster}
            contentFit="cover"
            accessible={false}
            style={StyleSheet.absoluteFill}
          />
          {/* The wall in the dark: the plaster's grain still shows faintly through the ink. */}
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: `${colors.background}E6` }]}
          />
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, overflow: "hidden" }}
          >
            <View style={{ zIndex: 1, paddingTop: insets.top + 24, paddingHorizontal: 20 }}>
              <View style={readable} className="gap-item">
                <Text
                  accessibilityRole="header"
                  style={{
                    fontFamily: fonts.display,
                    fontSize: 36,
                    lineHeight: 43,
                    color: colors.foreground,
                  }}
                >
                  {home.data?.headline ?? HEADLINE}
                </Text>
                {home.data?.tagline ? (
                  <Text
                    style={{
                      fontFamily: fonts.body,
                      fontSize: 18,
                      lineHeight: 27,
                      color: colors.foreground,
                    }}
                  >
                    {home.data.tagline}
                  </Text>
                ) : null}
              </View>
            </View>
            {/* The painting lives in the room between the words and the buttons, which stay on screen. Its edges fade
                into the wall, so it is sized to that room and never stretched or cut. */}
            <View
              style={{ flex: 1, minHeight: 160 }}
              onLayout={(event) => setRoom(event.nativeEvent.layout.height)}
            >
              {room > 0 ? (
                <Image
                  source={washing}
                  contentFit="contain"
                  accessibilityLabel="Hands washing a foot over a bowl of water."
                  style={{
                    position: "absolute",
                    opacity: 0.5,
                    width: paintingSide(room, width),
                    height: paintingSide(room, width),
                    left: (width - paintingSide(room, width)) / 2,
                    top: room / 2 - paintingSide(room, width) * PAINTING.centre,
                  }}
                />
              ) : null}
            </View>
          </ScrollView>
          <View style={{ paddingTop: 8, paddingHorizontal: 20, paddingBottom: insets.bottom + 16 }}>
            <View className="w-full max-w-[440px] gap-item self-center">
              <Action label="Create account" onPress={() => leave("/sign-up")} />
              <Pressable
                onPress={() => leave("church")}
                accessibilityRole="button"
                className="min-h-[56px] items-center justify-center rounded-control px-inset active:opacity-70"
                style={{ borderWidth: 2, borderColor: colors.foreground }}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodyBold,
                    fontSize: 18,
                    lineHeight: 24,
                    color: colors.foreground,
                  }}
                >
                  Register a church
                </Text>
              </Pressable>
              <View className="flex-row flex-wrap justify-around">
                {(
                  [
                    ["Sign in", "/sign-in"],
                    ["Look around first", undefined],
                  ] as const
                ).map(([label, to]) => (
                  <Pressable
                    key={label}
                    onPress={() => leave(to)}
                    accessibilityRole="button"
                    className="min-h-[48px] items-center px-item justify-center active:opacity-60"
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodyBold,
                        fontSize: 17,
                        lineHeight: 22,
                        color: colors.foreground,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
