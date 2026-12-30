import { router } from "expo-router";
import { FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { KindBadge } from "@/components/KindBadge";
import { Shelf } from "@/components/ui/Shelf";
import { WayBadge } from "@/components/WayBadge";
import { useFeed } from "@/lib/feed";
import { useHome } from "@/lib/home";
import { fonts, kinds, type Post } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import type { Way } from "@/lib/ways";

const HEADLINE = "Ministry happens on your street.";

function WaysSkeleton() {
  return (
    <View className="gap-item px-margin" accessibilityLabel="Loading">
      {[0, 1, 2, 3].map((i) => (
        <View key={i} className="flex-row items-center gap-item py-stack">
          <View className="h-[56px] w-[56px] rounded-control bg-muted" />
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
      onPress={() => router.push({ pathname: "/post/[kind]/[id]", params: { kind: "ministries", id: post.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${post.title}. ${post.place}`}
      className="min-h-[132px] justify-between gap-item rounded-card bg-card p-inset active:bg-secondary"
    >
      <KindBadge kind="ministries" size={36} />
      <View className="gap-inline">
        <Text
          numberOfLines={2}
          style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}
        >
          {post.title}
        </Text>
        {post.place ? (
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: kinds.ministries.tone }}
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
  const clearance = useTabBarClearance();
  const home = useHome();
  const ministries = useFeed("ministries");
  const newest = (ministries.data?.posts ?? []).slice(0, 8);
  const ways: Way[] = home.data?.ways ?? [];

  const header = (
    <View>
      <View className="gap-item px-margin">
        <Text style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 41, color: colors.foreground }}>
          {home.data?.headline ?? HEADLINE}
        </Text>
        {home.data?.tagline ? (
          <Text style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.mutedForeground }}>
            {home.data.tagline}
          </Text>
        ) : null}
      </View>

      <View className="mt-inset flex-row gap-item px-margin">
        <Pressable
          onPress={() => router.navigate("/map")}
          accessibilityRole="button"
          className="min-h-[52px] flex-1 items-center justify-center rounded-control bg-primary px-item active:opacity-80"
        >
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: colors.primaryForeground }}
          >
            View Ministry Map
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.navigate("/needs")}
          accessibilityRole="button"
          className="min-h-[52px] flex-1 items-center justify-center rounded-control px-item active:opacity-80"
          style={{
            backgroundColor: `${kinds.ministries.tone}26`,
            borderWidth: 1,
            borderColor: `${kinds.ministries.tone}73`,
          }}
        >
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: colors.foreground }}
          >
            View Needs
          </Text>
        </Pressable>
      </View>

      {newest.length > 0 ? (
        <View className="mt-group gap-item">
          <Text
            className="px-margin"
            style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.foreground }}
          >
            Neighbors are offering
          </Text>
          <Shelf
            data={newest}
            keyExtractor={(post) => post.id}
            itemWidth={236}
            accessibilityLabel="Newest ministries"
            renderItem={(post) => <MinistryCard post={post} />}
          />
        </View>
      ) : null}

      <Text
        className="mt-group px-margin pb-stack"
        style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.foreground }}
      >
        Ways to minister
      </Text>
    </View>
  );

  const empty =
    home.status === "failed" ? (
      <View className="items-start gap-item px-margin pt-stack">
        <Text style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.foreground }}>
          We couldn't load the ways to minister. Check your connection and try again.
        </Text>
        <Pressable
          onPress={home.retry}
          accessibilityRole="button"
          className="min-h-[44px] items-center justify-center rounded-control bg-primary px-margin active:opacity-80"
        >
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.primaryForeground }}>Try again</Text>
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
      contentContainerStyle={{
        ...readable,
        paddingTop: Platform.OS === "ios" ? 16 : insets.top + 16,
        paddingBottom: Platform.OS === "web" ? clearance : 16,
      }}
      ItemSeparatorComponent={() => (
        <View className="h-hairline bg-border" style={{ marginLeft: 20 + 56 + 12, marginRight: 20 }} />
      )}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push({ pathname: "/way/[id]", params: { id: item.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${item.label}. ${item.tagline}`}
          className="min-h-[76px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
        >
          <WayBadge id={item.id} tone={item.tone} />
          <View className="flex-1 gap-inline">
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}>
              {item.label}
            </Text>
            {item.tagline ? (
              <Text style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}>
                {item.tagline}
              </Text>
            ) : null}
          </View>
        </Pressable>
      )}
    />
  );
}
