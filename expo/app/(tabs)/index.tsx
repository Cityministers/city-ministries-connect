import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { KindBadge } from "@/components/KindBadge";
import { KindIcon } from "@/components/KindIcon";
import { Button } from "@/components/ui/Button";
import { Shelf } from "@/components/ui/Shelf";
import { WayBadge } from "@/components/WayBadge";
import { useFeed } from "@/lib/feed";
import { useHome } from "@/lib/home";
import { fonts, kinds, type Kind, type Post } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useMe } from "@/lib/me";
import { useNotices } from "@/lib/notices";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import type { Way } from "@/lib/ways";

const posting: { kind: "ministry" | "need" | "prayer"; feed: Kind; label: string }[] = [
  { kind: "ministry", feed: "ministries", label: "Start Ministering" },
  { kind: "need", feed: "needs", label: "Post a Need" },
  { kind: "prayer", feed: "prayers", label: "Post a Prayer" },
];

function WaysSkeleton() {
  return (
    <View className="gap-item px-margin" accessibilityLabel="Loading">
      {[0, 1, 2, 3].map((i) => (
        <View key={i} className="flex-row items-center gap-item py-stack">
          <View className="h-[72px] w-[72px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[16px] w-1/2 rounded-control bg-muted" />
            <View className="h-[12px] w-5/6 rounded-control bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

/** A neighbor's ministry as a card on the shelf. */
function MinistryCard({ post }: { post: Post }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/post/[kind]/[id]", params: { kind: "ministries", id: post.id } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${post.title}. ${post.place}`}
      className="min-h-[164px] justify-between gap-item rounded-card bg-card p-inset active:bg-secondary"
    >
      <KindBadge kind="ministries" iconId={post.wayId} size={56} />
      <View className="gap-inline">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 22,
            lineHeight: 28,
            color: colors.foreground,
          }}
        >
          {post.title}
        </Text>
        {post.place ? (
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 17,
              lineHeight: 22,
              color: kinds.ministries.tone,
            }}
          >
            {post.place}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const clearance = useTabBarClearance();
  const home = useHome();
  const { signedIn, loading: meLoading } = useMe();
  const notices = useNotices();
  const ministries = useFeed("ministries");
  const newest = (ministries.data?.posts ?? []).slice(0, 8);
  const ways: Way[] = home.data?.ways ?? [];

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

      <View className="mt-inset flex-row gap-item px-margin">
        <Pressable
          onPress={() => router.navigate("/map")}
          accessibilityRole="button"
          className="min-h-[64px] flex-1 items-center justify-center rounded-control bg-primary px-item py-item active:opacity-80"
        >
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 17,
              lineHeight: 22,
              color: colors.primaryForeground,
            }}
          >
            View Ministry Map
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.navigate("/needs")}
          accessibilityRole="button"
          className="min-h-[64px] flex-1 items-center justify-center rounded-control px-item py-item active:opacity-80"
          style={{
            backgroundColor: `${kinds.ministries.tone}26`,
            borderWidth: 1,
            borderColor: `${kinds.ministries.tone}73`,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 17,
              lineHeight: 22,
              color: colors.foreground,
            }}
          >
            View Needs
          </Text>
        </Pressable>
      </View>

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

      {newest.length > 0 ? (
        <View className="mt-group gap-item">
          <Text
            className="px-margin"
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              lineHeight: 28,
              color: colors.foreground,
            }}
          >
            Neighbors are offering
          </Text>
          <Shelf
            data={newest}
            keyExtractor={(post) => post.id}
            itemWidth={280}
            accessibilityLabel="Newest ministries"
            renderItem={(post) => <MinistryCard post={post} />}
          />
        </View>
      ) : null}

      <Text
        className="mt-group px-margin pb-stack"
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        Ways to minister
      </Text>
    </View>
  );

  const empty =
    home.status === "failed" ? (
      <View className="items-start gap-item px-margin pt-stack">
        <Text
          style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.foreground }}
        >
          We couldn't load the ways to minister. Check your connection and try again.
        </Text>
        <Pressable
          onPress={home.retry}
          accessibilityRole="button"
          className="min-h-[44px] items-center justify-center rounded-control bg-primary px-margin active:opacity-80"
        >
          <Text
            style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.primaryForeground }}
          >
            Try again
          </Text>
        </Pressable>
      </View>
    ) : (
      <WaysSkeleton />
    );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={ways}
      keyExtractor={(way) => way.id}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={
        signedIn || meLoading ? undefined : (
          <View className="mt-group px-margin">
            <Button className="min-h-[56px]" onPress={() => router.push("/sign-up")}>
              Start Your Ministry
            </Button>
          </View>
        )
      }
      contentContainerStyle={{
        ...readable,
        paddingTop: Platform.OS === "ios" ? 16 : insets.top + 16,
        paddingBottom: Platform.OS === "web" ? clearance : 16,
      }}
      ItemSeparatorComponent={() => (
        <View
          className="h-hairline bg-border"
          style={{ marginLeft: 20 + 72 + 12, marginRight: 20 }}
        />
      )}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push({ pathname: "/way/[id]", params: { id: item.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${item.label}. ${item.tagline}`}
          className="min-h-[96px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
        >
          <WayBadge id={item.id} tone={item.tone} />
          <View className="flex-1 gap-inline">
            <Text
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 22,
                lineHeight: 28,
                color: colors.foreground,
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
                  color: colors.mutedForeground,
                }}
              >
                {item.tagline}
              </Text>
            ) : null}
          </View>
        </Pressable>
      )}
    />
  );
}
