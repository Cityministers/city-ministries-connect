import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { findPost, useFeed } from "@/lib/feed";
import { fonts, kinds, type Kind } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

const postKinds: Kind[] = ["ministries", "needs", "prayers"];

export default function PostScreen() {
  const params = useLocalSearchParams<{ kind: string; id: string }>();
  const kind = postKinds.find((k) => k === params.kind) ?? "ministries";
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // Opened from a link, the list has not been read yet: read it, then find the post.
  const feed = useFeed(kind);
  const post = findPost(kind, params.id) ?? feed.data?.posts.find((p) => p.id === params.id);
  const k = kinds[kind];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        padding: 20,
        paddingBottom: insets.bottom + 32,
        gap: 16,
      }}
    >
      {post ? (
        <>
          <View className="flex-row items-center gap-item">
            <KindBadge kind={kind} iconId={post.wayId} size={56} />
            <View className="flex-1">
              <Text
                style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 18, color: k.tone }}
              >
                {k.one}
              </Text>
              {post.place ? (
                <Text
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 15,
                    lineHeight: 20,
                    color: colors.mutedForeground,
                  }}
                >
                  {post.place}
                </Text>
              ) : null}
            </View>
          </View>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 28,
              lineHeight: 34,
              color: colors.foreground,
            }}
          >
            {post.title}
          </Text>
          {post.body ? (
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 17,
                lineHeight: 24,
                color: colors.foreground,
              }}
            >
              {post.body}
            </Text>
          ) : null}
          {post.author ? (
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 15,
                lineHeight: 20,
                color: colors.mutedForeground,
              }}
            >
              {`Posted by ${post.author}`}
            </Text>
          ) : null}
          {post.verseText ? (
            <View className="mt-inset gap-stack">
              <Text
                style={{
                  fontFamily: fonts.bodyBold,
                  fontSize: 13,
                  lineHeight: 18,
                  color: colors.primary,
                }}
              >
                My motivation
              </Text>
              <Text
                style={{
                  fontFamily: fonts.bodyItalic,
                  fontSize: 15,
                  lineHeight: 22,
                  color: colors.foreground,
                }}
              >
                {post.verseText}
              </Text>
              {post.verseRef ? (
                <Text
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 13,
                    lineHeight: 18,
                    color: colors.mutedForeground,
                  }}
                >
                  {post.verseRef}
                </Text>
              ) : null}
            </View>
          ) : null}
          <View className="mt-group">
            {kind === "ministries" ? (
              <TextLink
                label="Message this member"
                onPress={() => router.push({ pathname: "/contact/[id]", params: { id: post.id } })}
              />
            ) : null}
            <TextLink
              label="Report this post"
              onPress={() =>
                router.push({
                  pathname: "/report/[kind]/[id]",
                  params: { kind, id: post.id },
                })
              }
            />
            <TextLink
              label="Block this member"
              onPress={() =>
                router.push({
                  pathname: "/block/[kind]/[id]",
                  params: { kind, id: post.id },
                })
              }
            />
          </View>
        </>
      ) : (
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 17,
            lineHeight: 22,
            color: colors.mutedForeground,
          }}
        >
          {feed.status === "loading"
            ? "Loading…"
            : feed.status === "failed"
              ? "We couldn't load this post. Go back and try again."
              : "This post is no longer available."}
        </Text>
      )}
    </ScrollView>
  );
}
