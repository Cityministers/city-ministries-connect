import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Heading, Note } from "@/components/Form";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useNotices, type Notice } from "@/lib/notices";
import { useThemeColors } from "@/lib/theme";

function when(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? "Yesterday" : `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function NoticeRow({ notice }: { notice: Notice }) {
  const colors = useThemeColors();
  const body = (
    <View className="flex-row gap-item rounded-card bg-card p-inset">
      <View
        className="mt-[8px] h-[10px] w-[10px] rounded-full"
        style={{ backgroundColor: notice.read ? "transparent" : colors.primary }}
      />
      <View className="flex-1 gap-inline">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 19,
            lineHeight: 25,
            color: colors.foreground,
          }}
        >
          {notice.title}
        </Text>
        {notice.body ? (
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 17,
              lineHeight: 24,
              color: colors.foreground,
            }}
          >
            {notice.body}
          </Text>
        ) : null}
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 20,
            color: colors.mutedForeground,
          }}
        >
          {when(notice.createdAt)}
        </Text>
      </View>
    </View>
  );
  // The server names the page; a page this version doesn't have opens nothing.
  const church = /^church\/([0-9a-f-]{36})$/.exec(notice.opens)?.[1];
  if (notice.opens !== "needs" && !church) return body;
  return (
    <Pressable
      onPress={() => (church ? router.push(`/church/${church}`) : router.navigate("/needs"))}
      accessibilityRole="button"
      accessibilityLabel={`${notice.title}. Opens ${church ? "the church's page" : "Needs"}.`}
      className="active:opacity-80"
    >
      {body}
    </Pressable>
  );
}

function Notices() {
  const insets = useSafeAreaInsets();
  const { notices, failed, reload, markRead } = useNotices();
  const waiting = notices !== undefined;

  // Leaving the page is what marks them read, so new ones keep their dot while you look.
  useFocusEffect(
    useCallback(() => {
      return () => {
        if (waiting) void markRead();
      };
    }, [waiting, markRead]),
  );

  const empty = failed ? (
    <View className="gap-item">
      <Note tone="plain">
        We couldn't load your notifications. Check your connection and try again.
      </Note>
      <Action label="Try again" onPress={() => void reload()} />
    </View>
  ) : notices ? (
    <Note tone="plain">
      Nothing yet. You'll hear here when a neighbor posts a need near you or your post goes live.
    </Note>
  ) : (
    <View className="gap-item" accessibilityLabel="Loading">
      {[0, 1, 2].map((i) => (
        <View key={i} className="h-[96px] rounded-card bg-muted" />
      ))}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={notices ?? []}
      keyExtractor={(notice) => notice.id}
      renderItem={({ item }) => <NoticeRow notice={item} />}
      ListHeaderComponent={<Heading>Notifications</Heading>}
      ListHeaderComponentStyle={{ paddingBottom: 16 }}
      ListEmptyComponent={empty}
      ItemSeparatorComponent={() => <View className="h-[12px]" />}
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32 }}
    />
  );
}

export default function NotificationsScreen() {
  return <AuthGate>{() => <Notices />}</AuthGate>;
}
