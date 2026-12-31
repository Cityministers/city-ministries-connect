import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { Action, Heading, Note, TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { useToast } from "@/components/ui/Toast";
import { deleteMyAccount, deleteMyPost } from "@/lib/api.gen";
import { refreshFeed } from "@/lib/feed";
import { useHome } from "@/lib/home";
import { fonts, kinds } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import type { Me } from "@/lib/me";
import { clearBlocked } from "@/lib/blocks";
import { clearMyPosts, useMyPosts, type MyPost } from "@/lib/my-posts";
import { signOut } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const feedOf = { ministry: "ministries", need: "needs", prayer: "prayers" } as const;
type KnownKind = keyof typeof feedOf;

/** A kind of post this build does not know yet (a newer website) is listed, but not edited or deleted from here. */
function known(post: MyPost): KnownKind | null {
  return post.kind === "ministry" || post.kind === "need" || post.kind === "prayer"
    ? post.kind
    : null;
}

function statusLine(post: MyPost): string {
  if (post.status === "pending") return "Waiting for the church to approve";
  if (post.status === "active") return [post.city, post.zip].filter(Boolean).join(" ");
  if (post.status === "met") return "Marked as met";
  return "Not showing to others";
}

function PostRow({ post, onDelete }: { post: MyPost; onDelete: (post: MyPost) => void }) {
  const colors = useThemeColors();
  const [asking, setAsking] = useState(false);
  const postKind = known(post);
  const kind = postKind ? feedOf[postKind] : "ministries";
  return (
    <View className="gap-stack px-margin py-item">
      <View className="flex-row items-center gap-item">
        <KindBadge kind={kind} iconId={post.wayId} />
        <View className="flex-1 gap-inline">
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 18,
              lineHeight: 24,
              color: colors.foreground,
            }}
          >
            {post.title}
          </Text>
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 20,
              color: kinds[kind].tone,
            }}
          >
            {`${postKind ? kinds[kind].one : "Other"} · ${statusLine(post)}`}
          </Text>
        </View>
      </View>
      {asking ? (
        <View className="gap-stack rounded-control bg-card p-inset">
          <Note tone="plain">Delete this post for good? This can't be undone.</Note>
          <View className="flex-row gap-item">
            <View className="flex-1">
              <Action label="Delete" kind="danger" onPress={() => onDelete(post)} />
            </View>
            <View className="flex-1">
              <Action label="Keep it" kind="quiet" onPress={() => setAsking(false)} />
            </View>
          </View>
        </View>
      ) : (
        <View className="flex-row gap-group">
          {postKind === "ministry" || postKind === "need" ? (
            <TextLink
              label="Edit"
              onPress={() =>
                router.push({ pathname: "/new/[kind]", params: { kind: postKind, edit: post.id } })
              }
            />
          ) : null}
          {postKind ? <TextLink label="Delete" onPress={() => setAsking(true)} /> : null}
        </View>
      )}
    </View>
  );
}

function Account({ me }: { me: Me }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const home = useHome();
  const mine = useMyPosts();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const open = (url: string | undefined) => {
    if (url) void WebBrowser.openBrowserAsync(url);
  };

  async function removePost(post: MyPost) {
    const kind = known(post);
    if (!kind) return;
    mine.remove(post);
    try {
      await deleteMyPost({ kind, id: post.id });
      refreshFeed(feedOf[kind]);
      toast.show({ message: "Post deleted" });
    } catch {
      await mine.reload();
      toast.show({ message: "We couldn't delete that post. Try again." });
    }
  }

  async function leave() {
    // Leave this screen first: it needs an account, and would otherwise send a signed-out member to sign in.
    router.replace("/");
    await signOut();
    clearMyPosts();
    clearBlocked();
  }

  async function removeAccount() {
    setDeleting(true);
    setError("");
    try {
      await deleteMyAccount();
      for (const kind of ["ministries", "needs", "prayers"] as const) refreshFeed(kind);
      router.replace("/");
      await signOut();
      clearMyPosts();
      clearBlocked();
      toast.show({ message: "Your account was deleted", duration: 6000 });
    } catch {
      setError("We couldn't delete your account. Check your connection and try again.");
      setDeleting(false);
    }
  }

  const header = (
    <View className="gap-inset px-margin pb-item">
      <View className="gap-inline">
        <Heading>{me.name || "Your account"}</Heading>
        <Note>{me.email}</Note>
        <Note>{[me.city, me.zip].filter(Boolean).join(" ")}</Note>
        <TextLink label="Change your name or place" onPress={() => router.push("/welcome")} />
      </View>
      <Action label="Your contacts" kind="quiet" onPress={() => router.push("/contacts")} />
      <View className="gap-item">
        <Action
          label="Start Ministering"
          onPress={() => router.push({ pathname: "/new/[kind]", params: { kind: "ministry" } })}
        />
        <View className="flex-row gap-item">
          <View className="flex-1">
            <Action
              label="Post a Need"
              kind="quiet"
              onPress={() => router.push({ pathname: "/new/[kind]", params: { kind: "need" } })}
            />
          </View>
          <View className="flex-1">
            <Action
              label="Post a Prayer"
              kind="quiet"
              onPress={() => router.push({ pathname: "/new/[kind]", params: { kind: "prayer" } })}
            />
          </View>
        </View>
      </View>
      <Text
        style={{
          fontFamily: fonts.display,
          fontSize: 22,
          lineHeight: 28,
          color: colors.foreground,
        }}
      >
        Your posts
      </Text>
    </View>
  );

  const footer = (
    <View className="mt-group gap-item px-margin">
      <View className="flex-row gap-group">
        <TextLink label="Terms" onPress={() => open(home.data?.termsUrl)} />
        <TextLink label="Privacy Policy" onPress={() => open(home.data?.privacyUrl)} />
      </View>
      <Action label="Sign out" kind="quiet" onPress={() => void leave()} />
      {confirming ? (
        <View className="gap-item rounded-control bg-card p-inset">
          <Note tone="plain">
            Deleting your account removes your profile and everything you have posted, for good.
            This can't be undone.
          </Note>
          {error ? <Note tone="error">{error}</Note> : null}
          <Action
            label="Delete my account for good"
            kind="danger"
            busy={deleting}
            onPress={() => void removeAccount()}
          />
          <Action
            label="Keep my account"
            kind="quiet"
            disabled={deleting}
            onPress={() => setConfirming(false)}
          />
        </View>
      ) : (
        <Action label="Delete account" kind="danger" onPress={() => setConfirming(true)} />
      )}
    </View>
  );

  const empty =
    mine.status === "loading" ? (
      <View className="gap-item px-margin" accessibilityLabel="Loading">
        {[0, 1, 2].map((i) => (
          <View key={i} className="h-[56px] rounded-control bg-muted" />
        ))}
      </View>
    ) : mine.status === "failed" ? (
      <View className="gap-item px-margin">
        <Note tone="plain">We couldn't load your posts. Check your connection and try again.</Note>
        <Action label="Try again" kind="quiet" onPress={() => void mine.reload()} />
      </View>
    ) : (
      <View className="px-margin">
        <Note>What you post will appear here, where you can edit or delete it.</Note>
      </View>
    );

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={mine.posts ?? []}
      keyExtractor={(post) => `${post.kind}-${post.id}`}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={empty}
      contentContainerStyle={{ ...readable, paddingTop: 20, paddingBottom: insets.bottom + 32 }}
      ItemSeparatorComponent={() => <View className="mx-margin h-hairline bg-border" />}
      renderItem={({ item }) => <PostRow post={item} onDelete={(post) => void removePost(post)} />}
    />
  );
}

export default function YouScreen() {
  return <AuthGate>{(me) => <Account me={me} />}</AuthGate>;
}
