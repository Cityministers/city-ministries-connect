import { useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Note } from "@/components/Form";
import { ApiError, sendMessage } from "@/lib/api.gen";
import { useThread, type ChatMessage } from "@/lib/chats";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { chatLimits } from "@/lib/limits";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { when } from "@/lib/when";

function Bubble({ message }: { message: ChatMessage }) {
  const colors = useThemeColors();
  return (
    <View
      className={message.mine ? "items-end" : "items-start"}
      accessible
      accessibilityLabel={`${message.mine ? "You" : "They"} wrote: ${message.body}. ${when(message.createdAt)}`}
    >
      <View
        className={
          message.mine
            ? "rounded-card bg-primary/15 px-inset py-item"
            : "rounded-card bg-card px-inset py-item"
        }
        style={{ maxWidth: "86%" }}
      >
        <Text
          style={{ fontFamily: fonts.body, fontSize: 18, lineHeight: 25, color: colors.foreground }}
        >
          {message.body}
        </Text>
      </View>
      <Text
        className="px-stack pt-inline"
        style={{
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 19,
          color: colors.mutedForeground,
        }}
      >
        {when(message.createdAt)}
      </Text>
    </View>
  );
}

function Conversation({ id }: { id: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { data, setData, failed, reload } = useThread(id);
  const list = useRef<FlatList<ChatMessage>>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = draft.trim().length >= chatLimits.body.min && !busy;

  async function send() {
    const body = draft.trim();
    if (!ready || !data) return;
    setBusy(true);
    setError("");
    // The message shows at once; it comes off again if the server refuses it.
    const mine: ChatMessage = {
      id: `sending-${Date.now()}`,
      body,
      mine: true,
      createdAt: new Date().toISOString(),
    };
    setData({ ...data, messages: [...data.messages, mine] });
    setDraft("");
    try {
      await sendMessage({ conversationId: id, body });
      await reload();
    } catch (problem) {
      setData(data);
      setDraft(body);
      setError(
        problem instanceof ApiError && problem.status === 403
          ? "You can't message this member."
          : "We couldn't send that. Check your connection and try again.",
      );
    }
    setBusy(false);
  }

  const heading = data ? (
    <View className="gap-inline pb-item">
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: 28,
          lineHeight: 34,
          color: colors.foreground,
        }}
      >
        {data.otherName}
      </Text>
      {data.subject ? (
        <Text
          style={{ fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.primary }}
        >
          {`About: ${data.subject}`}
        </Text>
      ) : null}
    </View>
  ) : undefined;

  const empty = failed ? (
    <View className="gap-item">
      <Note tone="plain">
        We couldn't load this conversation. Check your connection and try again.
      </Note>
      <Action label="Try again" onPress={() => void reload()} />
    </View>
  ) : data ? (
    <Note>No messages here yet.</Note>
  ) : (
    <View className="gap-item" accessibilityLabel="Loading">
      <View className="h-[36px] w-1/2 rounded-control bg-muted" />
      <View className="h-[64px] w-3/4 rounded-card bg-muted" />
      <View className="h-[64px] w-3/4 self-end rounded-card bg-muted" />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0}
    >
      <FlatList
        ref={list}
        className="flex-1 bg-background"
        data={data?.messages ?? []}
        keyExtractor={(message) => message.id}
        renderItem={({ item }) => <Bubble message={item} />}
        ListHeaderComponent={heading}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={() => <View className="h-[12px]" />}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={{ ...readable, padding: 20 }}
      />
      {data ? (
        <View
          className="bg-background"
          style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: insets.bottom }}
        >
          <View className="gap-stack px-margin py-item" style={readable}>
            {error ? <Note tone="error">{error}</Note> : null}
            <View className="flex-row items-end gap-stack">
              <TextInput
                accessibilityLabel="Write a message"
                placeholder="Write a message"
                placeholderTextColor={colors.mutedForeground}
                value={draft}
                onChangeText={setDraft}
                multiline
                maxLength={chatLimits.body.max}
                className="min-h-[52px] flex-1 rounded-control bg-input px-inset py-item"
                style={{
                  fontFamily: fonts.body,
                  fontSize: 18,
                  lineHeight: 24,
                  maxHeight: 140,
                  color: colors.foreground,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
              <Pressable
                onPress={ready ? () => void send() : undefined}
                accessibilityRole="button"
                accessibilityLabel="Send"
                accessibilityState={{ disabled: !ready, busy }}
                className="min-h-[52px] min-w-[52px] items-center justify-center rounded-control bg-primary active:opacity-80"
                style={{ opacity: ready ? 1 : 0.5 }}
              >
                <SymbolView
                  {...symbolProps("paperplane")}
                  size={24}
                  tintColor={colors.primaryForeground}
                  style={{ width: 24, height: 24 }}
                />
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AuthGate>{() => <Conversation id={id} />}</AuthGate>;
}
