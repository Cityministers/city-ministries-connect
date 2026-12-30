import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, usePathname } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "@/components/Form";
import { fonts } from "@/lib/kinds";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const fresco = require("../assets/splash-fresco.jpg");
// The fresco's own shape (852 x 1846): its painted title is the page's title.
const FRESCO_RATIO = 852 / 1846;

// Once per launch: after a choice is made the opening page stays away until the app is opened again.
let answered = false;

/**
 * The opening page: the fresco, then a choice between creating an account, signing in and
 * looking around. Members who are already signed in go straight to the app.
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

  const showing = eligible && !gone && (loading || !session);

  function leave(to?: "/sign-up" | "/sign-in") {
    answered = true;
    setGone(true);
    if (to) router.push({ pathname: to, params: { next: "/" } });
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
      {showing ? (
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
              locations={[0, 0.38, 1]}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                paddingTop: 96,
                paddingHorizontal: 20,
                paddingBottom: insets.bottom + 16,
              }}
            >
              <View className="w-full max-w-[440px] gap-item self-center">
                <Action label="Create account" onPress={() => leave("/sign-up")} />
                <Action label="Sign in" kind="quiet" onPress={() => leave("/sign-in")} />
                <Pressable
                  onPress={() => leave()}
                  accessibilityRole="button"
                  className="min-h-[48px] items-center justify-center active:opacity-60"
                >
                  <Text
                    style={{
                      fontFamily: fonts.bodyBold,
                      fontSize: 17,
                      lineHeight: 22,
                      color: colors.foreground,
                    }}
                  >
                    Look around first
                  </Text>
                </Pressable>
              </View>
            </LinearGradient>
          )}
        </View>
      ) : null}
    </View>
  );
}
