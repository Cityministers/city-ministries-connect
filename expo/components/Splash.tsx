import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, usePathname } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "@/components/Form";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const fresco = require("../assets/splash-fresco.jpg");
// The fresco's own shape (852 x 1846): its painted title is the page's title.
const FRESCO_RATIO = 852 / 1846;

const HEADLINE = "Ministry happens on your street.";

// Once per launch: after a choice is made the opening page stays away until the app is opened again.
let answered = false;

/**
 * The opening pages: the fresco, then what City Ministers is with the choice between creating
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
  // The fresco first, then the page that says what City Ministers is, then the account pages.
  const [page, setPage] = useState<"fresco" | "about">("fresco");
  const home = useHome();

  const showing = eligible && !gone && (loading || !session);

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
                <Action label="Continue" onPress={() => setPage("about")} />
              </View>
            </LinearGradient>
          )}
        </View>
      ) : null}
      {showing && page === "about" ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: colors.background,
              paddingTop: insets.top + 16,
              paddingBottom: insets.bottom + 16,
              paddingHorizontal: 20,
            },
          ]}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ ...readable, flexGrow: 1, justifyContent: "center", gap: 20 }}
          >
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: fonts.display,
                fontSize: 40,
                lineHeight: 48,
                color: colors.foreground,
              }}
            >
              {home.data?.headline ?? HEADLINE}
            </Text>
            {home.data?.tagline ? (
              <Text
                style={{
                  fontFamily: fonts.body,
                  fontSize: 20,
                  lineHeight: 30,
                  color: colors.foreground,
                }}
              >
                {home.data.tagline}
              </Text>
            ) : null}
          </ScrollView>
          <View className="w-full max-w-[440px] gap-item self-center pt-inset">
            <Action label="Create account" onPress={() => leave("/sign-up")} />
            <Action label="Register a church" kind="quiet" onPress={() => leave("church")} />
            <View className="flex-row gap-item">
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
                  className="min-h-[48px] flex-1 items-center justify-center active:opacity-60"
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
      ) : null}
    </View>
  );
}
