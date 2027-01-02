import { Image } from "expo-image";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { ContactFace } from "@/components/ContactFace";
import { Action, Heading, Note, TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { ProfilePosts } from "@/components/ProfilePosts";
import { useToast } from "@/components/ui/Toast";
import {
  closeFreeItem,
  deleteMyAccount,
  deleteMyFreeItem,
  deleteMyPost,
  removeMyPhoto,
  removeShot,
  setMyPhoto,
} from "@/lib/api.gen";
import { serverWords } from "@/lib/api-words";
import { refreshFeed } from "@/lib/feed";
import { dropFree } from "@/lib/free";
import { useHome } from "@/lib/home";
import { fonts, kinds } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { showMyPhoto, type Me } from "@/lib/me";
import { canPickPhoto, pickPhoto } from "@/lib/photo";
import { symbolProps } from "@/lib/symbols";
import { clearBlocked } from "@/lib/blocks";
import { clearMyPosts, useMyPosts, type MyPost } from "@/lib/my-posts";
import {
  freeState,
  shotState,
  useMyUploads,
  type MyFreeItem,
  type MyShot,
} from "@/lib/my-uploads";
import { signOut } from "@/lib/supabase-auth";
import { radius, useThemeColors } from "@/lib/theme";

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

/** One of the member's own videos or free items: its picture, title and state, then what they can do with it. */
function UploadRow({
  picture,
  tall,
  title,
  state,
  question,
  onOpen,
  taken,
  onDelete,
}: {
  picture: string | null;
  /** A video's picture is upright; a free item's is square. */
  tall: boolean;
  title: string;
  state: string;
  /** What is asked before it is deleted for good. */
  question: string;
  onOpen: () => void;
  /** Given for a free item that is listed: "Mark as taken" takes it off the board. */
  taken?: () => void;
  onDelete: () => void;
}) {
  const colors = useThemeColors();
  const [asking, setAsking] = useState(false);
  return (
    <View className="gap-stack px-margin py-item">
      <View className="flex-row items-center gap-item">
        <View
          className="overflow-hidden bg-muted"
          style={{ width: 56, height: tall ? 84 : 56, borderRadius: radius.control }}
        >
          {picture ? (
            <Image
              source={{ uri: picture }}
              contentFit="cover"
              accessible={false}
              style={{ width: "100%", height: "100%" }}
            />
          ) : null}
        </View>
        <View className="flex-1 gap-inline">
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 18,
              lineHeight: 24,
              color: colors.foreground,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 20,
              color: colors.mutedForeground,
            }}
          >
            {state}
          </Text>
        </View>
      </View>
      {asking ? (
        <View className="gap-stack rounded-control bg-card p-inset">
          <Note tone="plain">{question}</Note>
          <View className="flex-row gap-item">
            <View className="flex-1">
              <Action label="Delete" kind="danger" onPress={onDelete} />
            </View>
            <View className="flex-1">
              <Action label="Keep it" kind="quiet" onPress={() => setAsking(false)} />
            </View>
          </View>
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-x-group">
          <TextLink label="Open" onPress={onOpen} />
          {taken ? <TextLink label="Mark as taken" onPress={taken} /> : null}
          <TextLink label="Delete" onPress={() => setAsking(true)} />
        </View>
      )}
    </View>
  );
}

type Row =
  | { key: string; type: "post"; post: MyPost }
  | { key: string; type: "shot"; shot: MyShot }
  | { key: string; type: "free"; item: MyFreeItem }
  | { key: string; type: "title"; title: string }
  | { key: string; type: "action" }
  | { key: string; type: "note"; note: "posts" | "shots" | "free" };

function Account({ me }: { me: Me }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const home = useHome();
  const mine = useMyPosts();
  const uploads = useMyUploads();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");

  async function choosePhoto() {
    setPhotoError("");
    let picked;
    try {
      picked = await pickPhoto();
    } catch (failure) {
      setPhotoError(
        failure instanceof Error && failure.message === "too-large"
          ? "That photo is too large. Choose a different one."
          : "We couldn't open that photo. Choose a different one.",
      );
      return;
    }
    if (!picked) return;
    setSavingPhoto(true);
    try {
      const saved = await setMyPhoto({ photo: picked.base64 });
      showMyPhoto(saved.photoUrl);
      toast.show({ message: "Profile photo updated" });
    } catch (problem) {
      setPhotoError(
        serverWords(problem) || "We couldn't save that photo. Check your connection and try again.",
      );
    }
    setSavingPhoto(false);
  }

  async function dropPhoto() {
    const before = me.photoUrl;
    setPhotoError("");
    showMyPhoto(null);
    try {
      await removeMyPhoto();
      toast.show({ message: "Profile photo removed" });
    } catch {
      showMyPhoto(before);
      setPhotoError("We couldn't remove your photo. Check your connection and try again.");
    }
  }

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

  async function removeMyShot(shot: MyShot) {
    uploads.dropShot(shot.id);
    try {
      await removeShot({ id: shot.id });
      toast.show({ message: "Video deleted" });
    } catch {
      await uploads.reload();
      toast.show({ message: "We couldn't delete that video. Try again." });
    }
  }

  async function closeMyFreeItem(item: MyFreeItem, how: "taken" | "delete") {
    uploads.dropFreeItem(item.id);
    dropFree(item.id);
    try {
      if (how === "taken") await closeFreeItem({ id: item.id });
      else await deleteMyFreeItem({ id: item.id });
      toast.show({ message: how === "taken" ? "Marked as taken" : "Free item deleted" });
    } catch {
      await uploads.reload();
      toast.show({ message: "That didn't go through. Try again." });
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
      <View className="flex-row items-center gap-inset">
        <ContactFace url={me.photoUrl} size={96} enlarge />
        <View className="flex-1 items-start">
          {canPickPhoto ? (
            <Pressable
              onPress={() => void choosePhoto()}
              disabled={savingPhoto}
              accessibilityRole="button"
              accessibilityLabel={me.photoUrl ? "Change photo" : "Add a photo"}
              accessibilityState={{ busy: savingPhoto }}
              className="min-h-[48px] flex-row items-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
            >
              {savingPhoto ? (
                <ActivityIndicator color={colors.foreground} />
              ) : (
                <SymbolView
                  {...symbolProps("photo.on.rectangle")}
                  size={22}
                  tintColor={colors.foreground}
                  style={{ width: 22, height: 22 }}
                />
              )}
              <Text
                style={{
                  fontFamily: fonts.bodyBold,
                  fontSize: 17,
                  lineHeight: 22,
                  color: colors.foreground,
                }}
              >
                {me.photoUrl ? "Change photo" : "Add a photo"}
              </Text>
            </Pressable>
          ) : (
            <Note>Update the app to add a photo.</Note>
          )}
          {me.photoUrl && !savingPhoto ? (
            <TextLink label="Remove photo" onPress={() => void dropPhoto()} />
          ) : null}
        </View>
      </View>
      {photoError ? <Note tone="error">{photoError}</Note> : null}
      <View className="gap-inline">
        <Heading>{me.name || "Your account"}</Heading>
        <Note>{me.email}</Note>
        <Note>{[me.city, me.zip].filter(Boolean).join(" ")}</Note>
        <TextLink label="Change your name or place" onPress={() => router.push("/welcome")} />
      </View>
      <Action label="Your contacts" kind="quiet" onPress={() => router.push("/contacts")} />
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
      <ProfilePosts person={`u.${me.id}`} mine />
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

  const postsNote =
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
        <Note>What you post from the home page or your church page will appear here, where you can edit or delete it.</Note>
      </View>
    );

  /** What stands in for the videos or the free items while they load, fail, or are none yet. */
  const uploadsNote = (none: string) =>
    uploads.status === "loading" ? (
      <View className="px-margin" accessibilityLabel="Loading">
        <View className="h-[56px] rounded-control bg-muted" />
      </View>
    ) : uploads.status === "failed" ? (
      <View className="gap-item px-margin">
        <Note tone="plain">We couldn't load these. Check your connection and try again.</Note>
        <Action label="Try again" kind="quiet" onPress={() => void uploads.reload()} />
      </View>
    ) : (
      <View className="px-margin">
        <Note>{none}</Note>
      </View>
    );

  const posts = mine.posts ?? [];
  const shots = uploads.shots ?? [];
  const freeItems = uploads.freeItems ?? [];
  const rows: Row[] = [
    ...(posts.length
      ? posts.map((post): Row => ({ key: `${post.kind}-${post.id}`, type: "post", post }))
      : [{ key: "posts-note", type: "note", note: "posts" } satisfies Row]),
    { key: "shots-title", type: "title", title: "Your videos" },
    { key: "shots-post", type: "action" },
    ...(shots.length
      ? shots.map((shot): Row => ({ key: `shot-${shot.id}`, type: "shot", shot }))
      : [{ key: "shots-note", type: "note", note: "shots" } satisfies Row]),
    { key: "free-title", type: "title", title: "Your free items" },
    ...(freeItems.length
      ? freeItems.map((item): Row => ({ key: `free-${item.id}`, type: "free", item }))
      : [{ key: "free-note", type: "note", note: "free" } satisfies Row]),
  ];

  function renderRow(row: Row) {
    if (row.type === "post")
      return <PostRow post={row.post} onDelete={(post) => void removePost(post)} />;
    if (row.type === "title")
      return (
        <Text
          accessibilityRole="header"
          className="px-margin pb-item pt-group"
          style={{
            fontFamily: fonts.display,
            fontSize: 22,
            lineHeight: 28,
            color: colors.foreground,
          }}
        >
          {row.title}
        </Text>
      );
    if (row.type === "action")
      return (
        <View className="px-margin pb-item">
          <Action label="Post a video" kind="quiet" onPress={() => router.push("/shots/new")} />
        </View>
      );
    if (row.type === "note")
      return row.note === "posts"
        ? postsNote
        : uploadsNote(
            row.note === "shots"
              ? "Videos you post will appear here and on your profile, where you can delete them."
              : "Free items you offer will appear here, where you can mark them taken or delete them.",
          );
    if (row.type === "shot") {
      const shot = row.shot;
      return (
        <UploadRow
          tall
          picture={shot.coverUrl}
          title={shot.title}
          state={shotState(shot)}
          question="Delete this video for good? This can't be undone."
          onOpen={() => router.push({ pathname: "/shots/[id]", params: { id: shot.id } })}
          onDelete={() => void removeMyShot(shot)}
        />
      );
    }
    const item = row.item;
    const church = item.church;
    return (
      <UploadRow
        tall={false}
        picture={item.photoUrl}
        title={item.title}
        state={freeState(item)}
        question="Delete this free item for good? This can't be undone."
        onOpen={() =>
          church
            ? router.push({ pathname: "/church/[id]", params: { id: church.id } })
            : router.push({ pathname: "/free-item/[id]", params: { id: item.id } })
        }
        taken={item.state === "active" ? () => void closeMyFreeItem(item, "taken") : undefined}
        onDelete={() => void closeMyFreeItem(item, "delete")}
      />
    );
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={rows}
      keyExtractor={(row) => row.key}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      contentContainerStyle={{ ...readable, paddingTop: 20, paddingBottom: insets.bottom + 32 }}
      ItemSeparatorComponent={({ leadingItem }: { leadingItem: Row }) =>
        leadingItem.type === "title" || leadingItem.type === "note" ? (
          <View />
        ) : (
          <View className="mx-margin h-hairline bg-border" />
        )
      }
      renderItem={({ item }) => renderRow(item)}
    />
  );
}

export default function YouScreen() {
  return <AuthGate>{(me) => <Account me={me} />}</AuthGate>;
}
