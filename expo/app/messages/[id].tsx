import { useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import type React from "react";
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
import { EnlargePhoto } from "@/components/EnlargePhoto";
import { VideoTile } from "@/components/VideoTile";
import { Action, Note } from "@/components/Form";
import { HeartPicker } from "@/components/Hearts";
import {
  agreeInConversation,
  ApiError,
  leaveHearts,
  sendMessage,
  startMessageVideo,
} from "@/lib/api.gen";
import { serverWords } from "@/lib/api-words";
import { useThread, type ChatMessage, type Thread } from "@/lib/chats";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { chatLimits, mediaWords } from "@/lib/limits";
import { canPickPhoto, pickMedia, sendFile, type PickedMedia } from "@/lib/photo";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { videoStills } from "@/lib/video-cover";
import { when } from "@/lib/when";

const MEDIA_SIDE = 232;

function Bubble({ message }: { message: ChatMessage }) {
  const colors = useThemeColors();
  const media = message.media;
  // A photo or video sent without words carries a plain line for older copies of the app; here the picture says it.
  const words =
    media && message.body === mediaWords[media.video ? "video" : "photo"] ? "" : message.body;
  const who = message.mine ? "You" : "They";
  return (
    <View
      className={message.mine ? "items-end gap-inline" : "items-start gap-inline"}
      // With a picture or video inside, each part is reached on its own so it can be opened.
      accessible={!media}
      accessibilityLabel={`${who} wrote: ${message.body}. ${when(message.createdAt)}`}
    >
      {media?.video ? (
        <VideoTile
          url={media.url}
          label={`the video ${message.mine ? "you sent" : "they sent"}`}
          width={MEDIA_SIDE}
          height={160}
        />
      ) : media ? (
        <EnlargePhoto source={{ uri: media.url }} what={`Photo ${message.mine ? "you sent" : "they sent"}`}>
          <Image
            source={{ uri: media.url }}
            contentFit="cover"
            transition={150}
            accessibilityLabel=""
            style={{
              width: MEDIA_SIDE,
              height: MEDIA_SIDE,
              borderRadius: 14,
              backgroundColor: colors.muted,
            }}
          />
        </EnlargePhoto>
      ) : null}
      {words ? (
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
            {words}
          </Text>
        </View>
      ) : null}
      <Text
        className="px-stack"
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

/** Why a chosen photo or video cannot be sent, in plain words. */
function pickWords(problem: unknown): string {
  const code = problem instanceof Error ? problem.message : "";
  return code === "too-large"
    ? "That file is too large to send. Choose a shorter video or a smaller photo."
    : code === "unsupported"
      ? "That kind of video can't be sent. Choose an MP4 or MOV video."
      : code === "unavailable"
        ? "Update the app to send photos and videos."
        : "We couldn't open that. Try a different photo or video.";
}

/** The photo or video waiting to go with the next message, with a way to take it off again. */
function Attached({ media, busy, onRemove }: { media: PickedMedia; busy: boolean; onRemove: () => void }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-item rounded-control bg-card p-stack">
      {media.photo ? (
        <Image
          source={{ uri: media.photo.uri }}
          contentFit="cover"
          accessibilityLabel=""
          style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: colors.muted }}
        />
      ) : (
        <View className="h-[56px] w-[56px] items-center justify-center rounded-control bg-muted">
          <SymbolView
            {...symbolProps("video")}
            size={26}
            tintColor={colors.foreground}
            style={{ width: 26, height: 26 }}
          />
        </View>
      )}
      <Text
        className="flex-1"
        style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 23, color: colors.foreground }}
      >
        {busy
          ? media.photo
            ? "Sending your photo…"
            : "Sending your video. Keep this page open…"
          : media.photo
            ? "Photo ready to send"
            : "Video ready to send"}
      </Text>
      {busy ? null : (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={media.photo ? "Remove photo" : "Remove video"}
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-secondary active:opacity-80"
        >
          <SymbolView
            {...symbolProps("xmark")}
            size={20}
            tintColor={colors.foreground}
            style={{ width: 20, height: 20 }}
          />
        </Pressable>
      )}
    </View>
  );
}

type Deal = NonNullable<Thread["deal"]>;

/**
 * The agreement in a conversation about a free item or a ministry. The poster agrees, after
 * reading who will be able to review them; then that one person leaves hearts.
 */
function DealCard({
  id,
  deal,
  name,
  onChange,
}: {
  id: string;
  deal: Deal;
  name: string;
  onChange: () => Promise<void>;
}) {
  const colors = useThemeColors();
  const [asking, setAsking] = useState(false);
  const [hearts, setHearts] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const free = deal.kind === "free";

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
      setAsking(false);
      await onChange();
    } catch (problem) {
      setError(serverWords(problem) || "That didn't go through. Check your connection and try again.");
    }
    setBusy(false);
  }

  let inside: React.ReactNode = null;
  if (deal.canAgree) {
    inside = asking ? (
      <>
        <Note tone="plain">
          {`Only ${name} will be able to leave hearts and a review on your profile for this. No one else can.`}
        </Note>
        {free ? <Note>Your item comes off the Free board once you agree.</Note> : null}
        <Action label="Yes, agree" busy={busy} onPress={() => void run(() => agreeInConversation({ conversationId: id }))} />
        <Action label="Not yet" kind="quiet" disabled={busy} onPress={() => setAsking(false)} />
      </>
    ) : (
      <>
        <Action
          label={free ? `Agree to give this to ${name}` : `Agree to serve ${name}`}
          onPress={() => setAsking(true)}
        />
        <Note>After you agree, only {name} can leave hearts for this on your profile.</Note>
      </>
    );
  } else if (deal.canReview) {
    inside = (
      <>
        <Note tone="plain">
          {free
            ? `${name} agreed to give this to you. Once you have it, leave them hearts.`
            : `${name} agreed to serve you. Once it is done, leave them hearts.`}
        </Note>
        <HeartPicker value={hearts} onChange={setHearts} />
        <TextInput
          accessibilityLabel="A few words (optional)"
          placeholder="A few words (optional)"
          placeholderTextColor={colors.mutedForeground}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={300}
          className="min-h-[72px] rounded-control bg-input px-inset py-item"
          style={{
            fontFamily: fonts.body,
            fontSize: 17,
            lineHeight: 24,
            color: colors.foreground,
            borderWidth: 1,
            borderColor: colors.border,
            textAlignVertical: "top",
          }}
        />
        <Action
          label="Leave hearts"
          busy={busy}
          disabled={hearts === 0}
          onPress={() =>
            void run(() => leaveHearts({ conversationId: id, hearts, note: note.trim() }))
          }
        />
        <Note>Only you can leave hearts for this, and only once.</Note>
      </>
    );
  } else if (deal.reviewed) {
    inside = <Note tone="plain">Hearts were left for this. They show on the profile.</Note>;
  } else if (deal.agreed) {
    inside = <Note tone="plain">{`You agreed. Only ${name} can leave hearts for this.`}</Note>;
  }
  if (!inside) return null;
  return (
    <View className="gap-stack rounded-card bg-card p-inset">
      {inside}
      {error ? <Note tone="error">{error}</Note> : null}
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
  const [attached, setAttached] = useState<PickedMedia | null>(null);
  const ready = (draft.trim().length >= chatLimits.body.min || attached != null) && !busy;

  async function attach() {
    setError("");
    try {
      const chosen = await pickMedia();
      if (chosen) setAttached(chosen);
    } catch (problem) {
      setError(pickWords(problem));
    }
  }

  async function send() {
    const body = draft.trim();
    const media = attached;
    if (!ready || !data) return;
    setBusy(true);
    setError("");
    // The message shows at once; it comes off again if the server refuses it.
    const mine: ChatMessage = {
      id: `sending-${Date.now()}`,
      body: body || (media ? mediaWords[media.photo ? "photo" : "video"] : ""),
      mine: true,
      createdAt: new Date().toISOString(),
      media: media
        ? media.photo
          ? { video: false, url: media.photo.uri }
          : { video: true, url: media.video.uri }
        : null,
    };
    // A video takes a while to send, so it stays in the waiting row until it has gone.
    if (!media?.video) {
      setData({ ...data, messages: [...data.messages, mine] });
      setAttached(null);
    }
    setDraft("");
    try {
      if (media?.video) {
        const frames = await videoStills(media.video.uri, media.video.seconds);
        const { uploadUrl, uploadId } = await startMessageVideo({
          conversationId: id,
          type: media.video.type,
        });
        await sendFile(uploadUrl, media.video);
        await sendMessage({ conversationId: id, body, video: { uploadId, frames } });
        setAttached(null);
      } else if (media?.photo) {
        await sendMessage({ conversationId: id, body, photo: media.photo.base64 });
      } else {
        await sendMessage({ conversationId: id, body });
      }
      await reload();
    } catch (problem) {
      setData(data);
      setDraft(body);
      setAttached(media);
      setError(
        problem instanceof ApiError && problem.status === 403
          ? "You can't message this member."
          : problem instanceof Error &&
              (problem.message === "too-large" || problem.message === "upload-failed")
            ? problem.message === "too-large"
              ? "That video is too large to send. Choose a shorter one."
              : "The video didn't finish uploading. Check your connection and try again."
            : serverWords(problem) ||
              (media && problem instanceof ApiError && problem.status >= 500
                ? `We couldn't check your ${media.photo ? "photo" : "video"} right now. Try again in a minute.`
                : "We couldn't send that. Check your connection and try again."),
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
      {data.deal ? (
        <View className="pt-stack">
          <DealCard id={id} deal={data.deal} name={data.otherName} onChange={reload} />
        </View>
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
            {attached ? (
              <Attached media={attached} busy={busy} onRemove={() => setAttached(null)} />
            ) : null}
            <View className="flex-row items-end gap-stack">
              {canPickPhoto ? (
                <Pressable
                  onPress={busy ? undefined : () => void attach()}
                  accessibilityRole="button"
                  accessibilityLabel="Add a photo or video"
                  accessibilityState={{ disabled: busy }}
                  className="min-h-[52px] min-w-[52px] items-center justify-center rounded-control bg-secondary active:opacity-80"
                  style={{ borderWidth: 1, borderColor: colors.border, opacity: busy ? 0.5 : 1 }}
                >
                  <SymbolView
                    {...symbolProps("photo.on.rectangle")}
                    size={24}
                    tintColor={colors.foreground}
                    style={{ width: 24, height: 24 }}
                  />
                </Pressable>
              ) : null}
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
