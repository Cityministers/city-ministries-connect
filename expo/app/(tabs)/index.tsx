import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { EventShelf } from "@/components/EventShelf";
import { FreeShelf } from "@/components/FreeShelf";
import { KindIcon } from "@/components/KindIcon";
import { MinisterShelf } from "@/components/MinisterShelf";
import { Button } from "@/components/ui/Button";
import { useDonate } from "@/lib/donate";
import { fonts, kinds, type Kind } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useMe } from "@/lib/me";
import { useNotices } from "@/lib/notices";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const posting: { kind: "ministry" | "need" | "prayer"; feed: Kind; label: string }[] = [
  { kind: "ministry", feed: "ministries", label: "Start Ministering" },
  { kind: "need", feed: "needs", label: "Post a Need" },
  { kind: "prayer", feed: "prayers", label: "Post a Prayer" },
];

export default function HomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const clearance = useTabBarClearance();
  const { signedIn, loading: meLoading } = useMe();
  const notices = useNotices();
  const donate = useDonate();

  const header = (
    <View>
      <View className="flex-row items-center gap-stack pl-margin pr-item">
        <Text
          className="flex-1"
          accessibilityRole="header"
          numberOfLines={1}
          style={{
            fontFamily: fonts.display,
            // The smallest phones give the title less room beside the bell and the menu.
            fontSize: width < 360 ? 21 : 26,
            lineHeight: width < 360 ? 28 : 32,
            color: colors.foreground,
          }}
        >
          City Ministers
        </Text>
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

      <EventShelf />

      <FreeShelf />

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

      <MinisterShelf />
    </View>
  );

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        ...readable,
        paddingTop: Platform.OS === "ios" ? 16 : insets.top + 16,
        paddingBottom: Platform.OS === "web" ? clearance : 16,
      }}
    >
      {header}
      <View className="mt-group gap-item px-margin">
        <Button variant="tinted" className="min-h-[56px]" onPress={donate}>
          Donate
        </Button>
        {signedIn || meLoading ? null : (
          <Button className="min-h-[56px]" onPress={() => router.push("/sign-up")}>
            Start Your Ministry
          </Button>
        )}
      </View>
    </ScrollView>
  );
}
