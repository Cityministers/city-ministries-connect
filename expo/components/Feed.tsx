import { router } from "expo-router";
import { FlatList, Platform, Pressable, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { KindBadge } from "@/components/KindBadge";
import { useFeed, type FeedState } from "@/lib/feed";
import { fonts, kinds, type Kind } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

type Row = { id: string; title: string; line: string; where: string; iconId: string | null };

function Skeleton() {
  return (
    <View className="gap-item px-margin" accessibilityLabel="Loading">
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} className="flex-row items-center gap-item py-stack">
          <View className="h-[48px] w-[48px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[16px] w-2/3 rounded-control bg-muted" />
            <View className="h-[12px] w-full rounded-control bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

type FeedHandle = FeedState & { retry: () => void; refresh: () => void };

/** One tab: a kind of thing, newest first, straight on the ground. */
export function Feed({ kind }: { kind: Kind }) {
  const feed = useFeed(kind);
  return <FeedList kind={kind} feed={feed} />;
}

/** The rows of one kind. `bare` drops the screen title and top room, for a list that sits under something else. */
export function FeedList({ kind, feed, bare = false }: { kind: Kind; feed: FeedHandle; bare?: boolean }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const k = kinds[kind];

  const rows: Row[] =
    kind === "churches"
      ? (feed.data?.churches ?? []).map((c) => ({ id: c.id, title: c.name, line: c.description, where: c.place, iconId: c.iconId ?? null }))
      : (feed.data?.posts ?? []).map((p) => ({ id: p.id, title: p.title, line: p.body, where: p.place, iconId: p.wayId ?? null }));

  const header = (
    <View className="px-margin pb-inset">
      <Text style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 41, color: colors.foreground }}>
        {k.title}
      </Text>
    </View>
  );

  const empty =
    feed.status === "loading" ? (
      <Skeleton />
    ) : feed.status === "failed" ? (
      <View className="items-start gap-item px-margin pt-inset">
        <Text style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.foreground }}>
          {`We couldn't load ${k.title.toLowerCase()}. Check your connection and try again.`}
        </Text>
        <Pressable
          onPress={feed.retry}
          accessibilityRole="button"
          className="min-h-[44px] items-center justify-center rounded-control bg-primary px-margin active:opacity-80"
        >
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.primaryForeground }}>Try again</Text>
        </Pressable>
      </View>
    ) : (
      <View className="px-margin pt-inset">
        <Text style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.mutedForeground }}>
          {k.empty}
        </Text>
      </View>
    );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={rows}
      keyExtractor={(row) => row.id}
      ListHeaderComponent={bare ? undefined : header}
      ListEmptyComponent={empty}
      contentContainerStyle={{
        ...readable,
        paddingTop: bare ? 0 : Platform.OS === "ios" ? 16 : insets.top + 16,
        paddingBottom: Platform.OS === "web" ? clearance : 16,
      }}
      refreshControl={
        <RefreshControl refreshing={feed.refreshing} onRefresh={feed.refresh} tintColor={colors.primary} />
      }
      ItemSeparatorComponent={() => (
        <View className="h-hairline bg-border" style={{ marginLeft: 20 + 48 + 12, marginRight: 20 }} />
      )}
      renderItem={({ item }) => (
        <Pressable
          onPress={() =>
            kind === "churches"
              ? router.push({ pathname: "/church/[id]", params: { id: item.id } })
              : router.push({ pathname: "/post/[kind]/[id]", params: { kind, id: item.id } })
          }
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${item.where}`}
          className="min-h-[72px] flex-row items-center gap-item px-margin py-item active:bg-secondary"
        >
          <KindBadge kind={kind} iconId={item.iconId} />
          <View className="flex-1 gap-inline">
            <Text
              numberOfLines={1}
              style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.foreground }}
            >
              {item.title}
            </Text>
            {item.line ? (
              <Text
                numberOfLines={2}
                style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.mutedForeground }}
              >
                {item.line}
              </Text>
            ) : null}
            {item.where ? (
              <Text style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: k.tone }}>{item.where}</Text>
            ) : null}
          </View>
        </Pressable>
      )}
    />
  );
}
