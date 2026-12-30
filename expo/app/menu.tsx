import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Heading } from "@/components/Form";
import { useDonate } from "@/lib/donate";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useMe } from "@/lib/me";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

function Row({
  icon,
  android,
  label,
  onPress,
}: {
  icon: SFSymbol;
  /** The Android and Quick view symbol, when the shared table has none for `icon`. */
  android?: AndroidSymbol;
  label: string;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="min-h-[60px] flex-row items-center gap-item rounded-control bg-card px-inset active:bg-secondary"
    >
      <SymbolView
        {...symbolProps(icon, { android })}
        size={26}
        tintColor={colors.primary}
        style={{ width: 26, height: 26 }}
      />
      <Text
        className="flex-1"
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 19,
          lineHeight: 25,
          color: colors.foreground,
        }}
      >
        {label}
      </Text>
      <SymbolView
        {...symbolProps("chevron.right")}
        size={18}
        tintColor={colors.mutedForeground}
        style={{ width: 18, height: 18 }}
      />
    </Pressable>
  );
}

export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const home = useHome();
  const { signedIn, me } = useMe();
  const donate = useDonate();
  const open = (url: string | undefined) => {
    if (url) void WebBrowser.openBrowserAsync(url);
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        padding: 20,
        paddingBottom: insets.bottom + 32,
        gap: 12,
      }}
    >
      <View className="pb-stack">
        <Heading>Menu</Heading>
      </View>
      {signedIn ? (
        <Row
          icon="person.circle"
          label={me?.name ? `${me.name.split(" ")[0]}'s account` : "Your account"}
          onPress={() => router.push("/you")}
        />
      ) : (
        <Row
          icon="person.badge.plus"
          label="Create account"
          onPress={() => router.push("/sign-up")}
        />
      )}
      {signedIn ? null : (
        <Row icon="person" label="Sign in" onPress={() => router.push("/sign-in")} />
      )}
      <Row icon="bell" label="Notifications" onPress={() => router.push("/notifications")} />
      {signedIn ? (
        <Row
          icon="bubble.left"
          android="chat"
          label="Messages"
          onPress={() => router.push("/messages")}
        />
      ) : null}
      {signedIn ? (
        <Row icon="person.2" label="Friends" onPress={() => router.push("/friends")} />
      ) : null}
      {signedIn ? (
        <Row
          icon="person.crop.circle.badge.xmark"
          android="block"
          label="Blocked members"
          onPress={() => router.push("/blocked")}
        />
      ) : null}
      <Row icon="heart" label="Donate" onPress={donate} />
      <Row icon="info.circle" label="About" onPress={() => router.push("/about")} />
      <Row
        icon="envelope"
        label="Contact"
        onPress={() => router.push({ pathname: "/message/[topic]", params: { topic: "contact" } })}
      />
      <Row
        icon="flag"
        label="Report a problem"
        onPress={() => router.push({ pathname: "/message/[topic]", params: { topic: "problem" } })}
      />
      <Row icon="lock" label="Privacy Policy" onPress={() => open(home.data?.privacyUrl)} />
      <Row icon="doc.text" label="Terms of Use" onPress={() => open(home.data?.termsUrl)} />
    </ScrollView>
  );
}
