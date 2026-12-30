import { router } from "expo-router";
import { Pressable, SectionList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Heading, Note } from "@/components/Form";
import { useToast } from "@/components/ui/Toast";
import { answerFriendRequest, removeFriend } from "@/lib/api.gen";
import { useFriends, type FriendEntry, type Friends } from "@/lib/chats";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

type Group = keyof Friends;

function Small({
  label,
  says,
  strong = false,
  onPress,
}: {
  label: string;
  says: string;
  strong?: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={says}
      className={
        strong
          ? "min-h-[48px] min-w-[88px] items-center justify-center rounded-control bg-primary px-inset active:opacity-80"
          : "min-h-[48px] min-w-[88px] items-center justify-center rounded-control bg-secondary px-inset active:opacity-80"
      }
    >
      <Text
        numberOfLines={1}
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 17,
          lineHeight: 22,
          color: strong ? colors.primaryForeground : colors.foreground,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const titles: Record<Group, string> = {
  requests: "Asked to be your friend",
  friends: "Your friends",
  sent: "Waiting for their answer",
};

function FriendsList() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, setData, failed, reload } = useFriends();

  /** The row moves at once; the list is read again if the server refuses. */
  async function change(next: Friends, send: () => Promise<unknown>, done: string) {
    setData(next);
    try {
      await send();
      toast.show({ message: done });
    } catch {
      toast.show({ message: "That didn't go through. Check your connection and try again." });
    }
    void reload();
  }

  const without = (group: Group, entry: FriendEntry): Friends => ({
    ...data!,
    [group]: data![group].filter((row) => row.id !== entry.id),
  });

  const buttons = (group: Group, entry: FriendEntry) =>
    group === "requests" ? (
      <>
        <Small
          label="Accept"
          says={`Accept ${entry.name}`}
          strong
          onPress={() =>
            void change(
              { ...without("requests", entry), friends: [entry, ...data!.friends] },
              () => answerFriendRequest({ id: entry.id, accept: true }),
              `You and ${entry.name} are friends`,
            )
          }
        />
        <Small
          label="Decline"
          says={`Decline ${entry.name}`}
          onPress={() =>
            void change(
              without("requests", entry),
              () => answerFriendRequest({ id: entry.id, accept: false }),
              "Request declined",
            )
          }
        />
      </>
    ) : (
      <Small
        label={group === "friends" ? "Remove" : "Cancel"}
        says={group === "friends" ? `Remove ${entry.name}` : `Cancel request to ${entry.name}`}
        onPress={() =>
          void change(
            without(group, entry),
            () => removeFriend({ id: entry.id }),
            group === "friends"
              ? `${entry.name} is no longer a friend`
              : "Friend request cancelled",
          )
        }
      />
    );

  const sections = data
    ? (["requests", "friends", "sent"] as const)
        .filter((group) => data[group].length > 0)
        .map((group) => ({ group, data: data[group] }))
    : [];

  const empty = failed ? (
    <View className="gap-item">
      <Note tone="plain">We couldn't load your friends. Check your connection and try again.</Note>
      <Action label="Try again" onPress={() => void reload()} />
    </View>
  ) : data ? (
    <View className="gap-item">
      <Note tone="plain">
        No friends yet. Open a person on the home page and choose Add friend.
      </Note>
      <Action label="See people offering to serve" onPress={() => router.dismissTo("/")} />
    </View>
  ) : (
    <View className="gap-item" accessibilityLabel="Loading">
      {[0, 1].map((i) => (
        <View key={i} className="h-[80px] rounded-card bg-muted" />
      ))}
    </View>
  );

  return (
    <SectionList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      sections={sections}
      keyExtractor={(entry) => entry.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={<Heading>Friends</Heading>}
      ListEmptyComponent={empty}
      ListHeaderComponentStyle={{ paddingBottom: 8 }}
      renderSectionHeader={({ section }) => (
        <Text
          accessibilityRole="header"
          className="pb-stack pt-item"
          style={{
            fontFamily: fonts.display,
            fontSize: 21,
            lineHeight: 27,
            color: colors.foreground,
          }}
        >
          {titles[section.group]}
        </Text>
      )}
      renderItem={({ item, section }) => (
        <View className="flex-row flex-wrap items-center gap-stack rounded-card bg-card p-inset">
          <Text
            className="flex-1"
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 19,
              lineHeight: 25,
              minWidth: 120,
              color: colors.foreground,
            }}
          >
            {item.name}
          </Text>
          {buttons(section.group, item)}
        </View>
      )}
      ItemSeparatorComponent={() => <View className="h-[12px]" />}
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32 }}
    />
  );
}

export default function FriendsScreen() {
  return <AuthGate>{() => <FriendsList />}</AuthGate>;
}
