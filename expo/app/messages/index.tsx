import { router } from "expo-router";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Heading, Note } from "@/components/Form";
import { useChats, type Chat } from "@/lib/chats";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import { when } from "@/lib/when";

function ChatRow({ chat }: { chat: Chat }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={() => router.push(`/messages/${chat.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${chat.unread ? "New message. " : ""}${chat.otherName}${
        chat.subject ? `, about ${chat.subject}` : ""
      }. ${chat.lastMessage}`}
      className="min-h-[84px] flex-row items-center gap-item rounded-card bg-card p-inset active:bg-secondary"
    >
      <View
        className={chat.unread ? "h-[12px] w-[12px] rounded-full bg-primary" : "h-[12px] w-[12px]"}
      />
      <View className="flex-1 gap-inline">
        <Text
          numberOfLines={1}
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 19,
            lineHeight: 25,
            color: colors.foreground,
          }}
        >
          {chat.otherName}
        </Text>
        {chat.subject ? (
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.primary }}
          >
            {chat.subject}
          </Text>
        ) : null}
        <Text
          numberOfLines={2}
          style={{
            fontFamily: chat.unread ? fonts.bodyBold : fonts.body,
            fontSize: 17,
            lineHeight: 22,
            color: chat.unread ? colors.foreground : colors.mutedForeground,
          }}
        >
          {chat.lastMessage}
        </Text>
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 20,
            color: colors.mutedForeground,
          }}
        >
          {when(chat.lastMessageAt)}
        </Text>
      </View>
    </Pressable>
  );
}

function Inbox() {
  const insets = useSafeAreaInsets();
  const { data, failed, reload } = useChats();

  const empty = failed ? (
    <View className="gap-item">
      <Note tone="plain">We couldn't load your messages. Check your connection and try again.</Note>
      <Action label="Try again" onPress={() => void reload()} />
    </View>
  ) : data ? (
    <View className="gap-item">
      <Note tone="plain">
        No messages yet. Open a person on the home page and choose Contact to start a conversation.
      </Note>
      <Action label="See people offering to serve" onPress={() => router.dismissTo("/")} />
    </View>
  ) : (
    <View className="gap-item" accessibilityLabel="Loading">
      {[0, 1, 2].map((i) => (
        <View key={i} className="h-[84px] rounded-card bg-muted" />
      ))}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={data?.conversations ?? []}
      keyExtractor={(chat) => chat.id}
      renderItem={({ item }) => <ChatRow chat={item} />}
      ListHeaderComponent={<Heading>Messages</Heading>}
      ListHeaderComponentStyle={{ paddingBottom: 16 }}
      ListEmptyComponent={empty}
      ItemSeparatorComponent={() => <View className="h-[12px]" />}
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32 }}
    />
  );
}

export default function MessagesScreen() {
  return <AuthGate>{() => <Inbox />}</AuthGate>;
}
