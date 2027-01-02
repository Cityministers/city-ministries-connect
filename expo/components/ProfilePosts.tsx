import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";

import { TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { useToast } from "@/components/ui/Toast";
import { listProfilePosts, removeProfileEvent, type ListProfilePostsOutput } from "@/lib/api.gen";
import { fonts } from "@/lib/kinds";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

type ProfilePost = ListProfilePostsOutput["posts"][number];

const LABEL: Record<string, string> = {
  ministry: "Offering",
  need: "Need",
  prayer: "Prayer",
  free: "Free",
  event: "Event",
};

/** "Sat, Jan 9, 6:00 PM" in the time zone the event was written in. */
function when(post: ProfilePost): string {
  if (!post.startsAt) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: post.timeZone ?? undefined,
    }).format(new Date(post.startsAt));
  } catch {
    return new Date(post.startsAt).toLocaleString();
  }
}
const BADGE = { ministry: "ministries", need: "needs", prayer: "prayers" } as const;

/** What a member posted to their own profile only; nothing shows when there is none. */
export function ProfilePosts({
  person,
  mine = false,
}: {
  person: string;
  /** On the member's own page: only their events, which are listed nowhere else, each with Delete. */
  mine?: boolean;
}) {
  const colors = useThemeColors();
  const toast = useToast();
  const { session } = useSession();
  const signedIn = Boolean(session);
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      let live = true;
      listProfilePosts({ id: person })
        .then((answer) => {
          if (live)
            setPosts(mine ? answer.posts.filter((post) => post.kind === "event") : answer.posts);
        })
        // The rest of the page stands on its own; this row simply stays away.
        .catch(() => undefined);
      return () => {
        live = false;
      };
    }, [person, signedIn, mine]),
  );
  async function remove(post: ProfilePost) {
    const before = posts;
    setPosts(before.filter((entry) => entry.id !== post.id));
    try {
      await removeProfileEvent({ id: post.id });
      toast.show({ message: "Event deleted" });
    } catch {
      setPosts(before);
      toast.show({ message: "That didn't delete. Check your connection and try again." });
    }
  }
  if (posts.length === 0) return null;
  return (
    <View className="gap-stack">
      <Text
        accessibilityRole="header"
        style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.foreground }}
      >
        {mine ? "Your events" : "On this profile"}
      </Text>
      {posts.map((post) => (
        <View key={`${post.kind}.${post.id}`} className="gap-stack rounded-card bg-card p-inset">
          {post.photoUrl ? (
            <Image
              source={{ uri: post.photoUrl }}
              contentFit="cover"
              accessibilityLabel={post.title}
              style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 12 }}
            />
          ) : null}
          <View className="flex-row items-center gap-item">
            {post.kind === "ministry" || post.kind === "need" || post.kind === "prayer" ? (
              <KindBadge kind={BADGE[post.kind]} iconId={post.wayId} size={44} />
            ) : null}
            <View className="flex-1">
              <Text
                style={{
                  fontFamily: fonts.body,
                  fontSize: 15,
                  lineHeight: 20,
                  color: colors.mutedForeground,
                }}
              >
                {[LABEL[post.kind] ?? "Post", post.place].filter(Boolean).join(" · ")}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.bodyBold,
                  fontSize: 20,
                  lineHeight: 26,
                  color: colors.foreground,
                }}
              >
                {post.title}
              </Text>
            </View>
          </View>
          {post.kind === "event" ? (
            <Text
              style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 24, color: colors.primary }}
            >
              {[when(post), post.venue].filter(Boolean).join(" · ")}
            </Text>
          ) : null}
          {post.body ? (
            <Text
              style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.foreground }}
            >
              {post.body}
            </Text>
          ) : null}
          {mine && post.kind === "event" ? (
            <TextLink label="Delete event" onPress={() => void remove(post)} />
          ) : null}
        </View>
      ))}
    </View>
  );
}
