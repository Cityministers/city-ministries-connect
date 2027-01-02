import { AUDIENCE_ERROR, AudienceChoice, type Audience } from "@/components/AudienceChoice";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Pressable, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGate } from "@/components/AuthGate";
import { CautionNote } from "@/components/CautionNote";
import { Action, Field, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { KindBadge } from "@/components/KindBadge";
import { NeedIconPicker } from "@/components/NeedIconPicker";
import { useToast } from "@/components/ui/Toast";
import { WayBadge } from "@/components/WayBadge";
import { ApiError, createMinistry, createNeed, createPrayer, updateMyPost } from "@/lib/api.gen";
import { refreshFeed, useFeed, type Church } from "@/lib/feed";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { hasPlace, limits } from "@/lib/limits";
import { useMe, type Me } from "@/lib/me";
import { findMyPost, useMyPosts } from "@/lib/my-posts";
import { useThemeColors } from "@/lib/theme";
import type { Way } from "@/lib/ways";

type PostKind = "ministry" | "need" | "prayer";
const feedOf = { ministry: "ministries", need: "needs", prayer: "prayers" } as const;
const wording = {
  ministry: {
    heading: "Start ministering",
    title: "Short title",
    titleHint: "For example: Rides to church",
    body: "What are you offering?",
    bodyHint: "Say what you can do, when, and who it is for.",
    post: "Post this ministry",
    done: "Your ministry is posted",
  },
  need: {
    heading: "Post a need",
    title: "Short title",
    titleHint: "For example: Ride to the clinic",
    body: "What do you need?",
    bodyHint: "Say what would help and when.",
    post: "Post this need",
    done: "Your need is posted",
  },
  prayer: {
    heading: "Post a prayer",
    title: "Short title",
    titleHint: "For example: My father's surgery",
    body: "Your prayer",
    bodyHint: "Write what you would like neighbors to pray for.",
    post: "Post this prayer",
    done: "Your prayer is posted",
  },
} as const;

/** Step one of a ministry: which of the ways to minister it is. */
function WayPicker({ onPick }: { onPick: (way: Way | null) => void }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const home = useHome();
  const ways = home.data?.ways ?? [];
  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={ways}
      keyExtractor={(way) => way.id}
      contentContainerStyle={{ ...readable, paddingTop: 20, paddingBottom: insets.bottom + 32 }}
      ListHeaderComponent={
        <View className="gap-item px-margin pb-item">
          <Heading>What kind of ministry?</Heading>
          <Note>Choose the one that fits best. You'll describe it next.</Note>
          <Action label="Something else" kind="quiet" onPress={() => onPick(null)} />
        </View>
      }
      ListEmptyComponent={
        home.status === "failed" ? (
          <View className="gap-item px-margin">
            <Note tone="plain">
              We couldn't load the list. Check your connection and try again.
            </Note>
            <Action label="Try again" onPress={home.retry} />
          </View>
        ) : (
          <View className="gap-item px-margin" accessibilityLabel="Loading">
            {[0, 1, 2, 3].map((i) => (
              <View key={i} className="h-[72px] rounded-control bg-muted" />
            ))}
          </View>
        )
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onPick(item)}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          className="min-h-[88px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
        >
          <WayBadge id={item.id} tone={item.tone} size={64} />
          <Text
            className="flex-1"
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 22,
              lineHeight: 28,
              color: colors.foreground,
            }}
          >
            {item.label}
          </Text>
        </Pressable>
      )}
    />
  );
}

/** Where a prayer goes: the neighborhood map, or one church's prayer wall. */
function ChurchChoice({
  church,
  onChange,
}: {
  church: Church | null;
  onChange: (church: Church | null) => void;
}) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 350);
    return () => clearTimeout(timer);
  }, [q]);
  const churches = useFeed("churches", search ? { q: search, by: "any" } : undefined);
  const matches = (churches.data?.churches ?? []).slice(0, 5);

  if (church) {
    return (
      <View className="gap-stack">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 17,
            lineHeight: 22,
            color: colors.foreground,
          }}
        >
          Sending to a church's prayer wall
        </Text>
        <View className="min-h-[64px] flex-row items-center gap-item rounded-control bg-card px-item py-stack">
          <KindBadge kind="churches" iconId={church.iconId ?? null} size={44} />
          <Text
            className="flex-1"
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 18,
              lineHeight: 24,
              color: colors.foreground,
            }}
          >
            {church.name}
          </Text>
        </View>
        <Note>This prayer waits for that church's moderators before others can see it.</Note>
        <TextLink label="Post to the neighborhood instead" onPress={() => onChange(null)} />
      </View>
    );
  }
  if (!open)
    return (
      <TextLink label="Send this to a church's prayer wall instead" onPress={() => setOpen(true)} />
    );
  return (
    <View className="gap-stack">
      <Field
        label="Find the church"
        value={q}
        onChangeText={setQ}
        placeholder="Type a church name, city or ZIP code"
        autoCorrect={false}
      />
      {matches.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => onChange(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}. ${item.place}`}
          className="min-h-[64px] flex-row items-center gap-item rounded-control bg-card px-item py-stack active:bg-secondary"
        >
          <KindBadge kind="churches" iconId={item.iconId ?? null} size={44} />
          <View className="flex-1">
            <Text
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: 18,
                lineHeight: 24,
                color: colors.foreground,
              }}
            >
              {item.name}
            </Text>
            {item.place ? (
              <Text
                style={{
                  fontFamily: fonts.body,
                  fontSize: 15,
                  lineHeight: 20,
                  color: colors.mutedForeground,
                }}
              >
                {item.place}
              </Text>
            ) : null}
          </View>
        </Pressable>
      ))}
      {churches.status === "ready" && matches.length === 0 ? (
        <Note>No church matches that yet.</Note>
      ) : null}
      <TextLink label="Never mind, post to the neighborhood" onPress={() => setOpen(false)} />
    </View>
  );
}

function PostForm({
  kind,
  me,
  wayParam,
  editId,
  churchParam,
}: {
  kind: PostKind;
  me: Me;
  wayParam?: string;
  editId?: string;
  /** Opened from a church's prayer wall: the prayer starts out addressed to that church. */
  churchParam?: string;
}) {
  const colors = useThemeColors();
  const toast = useToast();
  const home = useHome();
  const { reload } = useMe();
  const mine = useMyPosts();
  const editing = editId ? findMyPost(kind, editId) : undefined;
  const words = wording[kind];

  // undefined: a new ministry whose kind has not been chosen yet. null: "something else".
  const [wayId, setWayId] = useState<string | null | undefined>(
    kind !== "ministry" || editId ? null : (wayParam ?? undefined),
  );
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [city, setCity] = useState(editing?.city ?? me.city);
  const [zip, setZip] = useState(editing?.zip ?? me.zip);
  const [anonymous, setAnonymous] = useState(false);
  const [audience, setAudience] = useState<Audience | null>(null);
  const [church, setChurch] = useState<Church | null>(null);
  const churchList = useFeed("churches").data?.churches;
  const [churchAsked, setChurchAsked] = useState(Boolean(churchParam) && kind === "prayer");
  useEffect(() => {
    if (!churchAsked || !churchList) return;
    const found = churchList.find((c) => c.id === churchParam);
    if (found) setChurch(found);
    setChurchAsked(false);
  }, [churchAsked, churchList, churchParam]);
  // The icon a new need is filed under; neighbors search and browse by it.
  const [needIcon, setNeedIcon] = useState<string | null>(null);
  const [verseRef, setVerseRef] = useState("");
  const [verseText, setVerseText] = useState("");
  const [filled, setFilled] = useState(Boolean(editing) || !editId);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  // Opened straight on an edit link: fill the form once the member's posts arrive.
  useEffect(() => {
    if (filled || !editing) return;
    setTitle(editing.title);
    setBody(editing.body);
    setCity(editing.city);
    setZip(editing.zip);
    setFilled(true);
  }, [filled, editing]);

  if (editId && !filled) {
    return (
      <FormScreen>
        {mine.status === "loading" ? (
          <View className="gap-item" accessibilityLabel="Loading">
            <View className="h-[36px] w-2/3 rounded-control bg-muted" />
            <View className="h-[52px] rounded-control bg-muted" />
            <View className="h-[132px] rounded-control bg-muted" />
          </View>
        ) : mine.status === "failed" ? (
          <>
            <Note tone="plain">
              We couldn't load this post. Check your connection and try again.
            </Note>
            <Action label="Try again" onPress={() => void mine.reload()} />
          </>
        ) : (
          <>
            <Note tone="plain">This post is no longer here.</Note>
            <Action label="Back" onPress={() => router.back()} />
          </>
        )}
      </FormScreen>
    );
  }

  if (wayId === undefined) return <WayPicker onPick={(way) => setWayId(way ? way.id : null)} />;

  const way = wayId ? home.data?.ways.find((w) => w.id === wayId) : undefined;
  const titleLimit = kind === "prayer" ? limits.prayerTitle : limits.title;
  const bodyLimit = kind === "prayer" ? limits.prayer : limits.description;
  const titleError = title.trim().length < titleLimit.min ? "Give this a short title." : "";
  const bodyError =
    body.trim().length < bodyLimit.min ? `Write at least ${bodyLimit.min} characters.` : "";
  // An edited prayer keeps the place, church and name choice it was posted with.
  const editingPrayer = Boolean(editId) && kind === "prayer";
  const placeError =
    church || editingPrayer || hasPlace(city, zip)
      ? ""
      : "Enter a city or ZIP code so this lands in the right place.";

  const iconError =
    kind === "need" && !editId && !needIcon ? "Choose the icon closest to your need." : "";

  // A prayer sent to a church's wall already has its place, and an edit keeps the one it has.
  const asksAudience = !editId && !church;
  const audienceError = asksAudience && !audience ? AUDIENCE_ERROR : "";
  const profileOnly = asksAudience && audience === "profile";
  const sendAudience = asksAudience && audience ? { audience } : {};

  async function submit() {
    setTried(true);
    if (iconError || titleError || bodyError || placeError || audienceError) return;
    setBusy(true);
    setError("");
    const place = { city: city.trim(), zip: zip.trim() };
    try {
      if (editId) {
        await updateMyPost({
          kind,
          id: editId,
          title: title.trim(),
          description: body.trim(),
          ...place,
        });
        refreshFeed(feedOf[kind]);
        await mine.reload();
        toast.show({ message: "Your changes are saved" });
        router.back();
        return;
      }
      if (kind === "ministry") {
        await createMinistry({
          title: title.trim(),
          description: body.trim(),
          ...place,
          ...(wayId ? { wayId } : {}),
          ...(verseRef.trim() ? { verseRef: verseRef.trim(), verseText: verseText.trim() } : {}),
          ...sendAudience,
        });
      } else if (kind === "need") {
        await createNeed({
          title: title.trim(),
          description: body.trim(),
          ...place,
          ...(needIcon ? { wayId: needIcon } : {}),
          ...sendAudience,
        });
      } else {
        const made = await createPrayer({
          title: title.trim(),
          body: body.trim(),
          ...place,
          anonymous: profileOnly ? false : anonymous,
          ...(church ? { churchId: church.id } : {}),
          ...sendAudience,
        });
        if (made.pending) {
          refreshFeed("prayers");
          toast.show({
            message: `Sent to ${church?.name ?? "the church"} for approval`,
            duration: 6000,
          });
          router.replace("/you");
          return;
        }
      }
      refreshFeed(feedOf[kind]);
      if (profileOnly) {
        await mine.reload();
        toast.show({ message: "Posted to your profile only" });
        router.replace("/you");
        return;
      }
      toast.show({
        message: audience === "church" ? "Posted for your church only" : words.done,
      });
      router.replace(kind === "ministry" ? "/map" : kind === "need" ? "/needs" : "/prayers");
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 403 && kind === "need") {
        void reload();
        setError(
          "Please confirm your email before posting a need. Open the link we emailed you, then post again.",
        );
      } else if (failure instanceof ApiError && failure.status === 401) {
        setError("You've been signed out. Sign in again, then post.");
      } else {
        setError(
          "We couldn't post this. Check your connection and try again — nothing you wrote is lost.",
        );
      }
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>{editId ? "Edit your post" : words.heading}</Heading>
      {kind === "ministry" && !editId ? (
        <View className="gap-stack">
          <View className="min-h-[72px] flex-row items-center gap-item rounded-control bg-card px-item py-stack">
            {way ? (
              <WayBadge id={way.id} tone={way.tone} size={52} />
            ) : (
              <KindBadge kind="ministries" size={52} />
            )}
            <View className="flex-1">
              <Note tone="plain">{way ? way.label : "Something else"}</Note>
            </View>
          </View>
          <TextLink label="Choose a different kind" onPress={() => setWayId(undefined)} />
          <CautionNote paragraphs={way?.caution ?? []} />
        </View>
      ) : null}
      {kind === "need" && !editId ? (
        <NeedIconPicker
          chosen={needIcon}
          onChoose={setNeedIcon}
          error={tried ? iconError || undefined : undefined}
        />
      ) : null}
      {kind === "need" && !me.emailConfirmed ? (
        <Note tone="plain">
          To post a need, first confirm your email with the link we sent you when you signed up.
        </Note>
      ) : null}
      <Field
        label={words.title}
        value={title}
        onChangeText={setTitle}
        placeholder={words.titleHint}
        max={titleLimit.max}
        error={tried ? titleError || undefined : undefined}
      />
      <Field
        label={words.body}
        value={body}
        onChangeText={setBody}
        placeholder={words.bodyHint}
        multiline
        max={bodyLimit.max}
        error={tried ? bodyError || undefined : undefined}
      />
      {kind === "prayer" && !editId ? <ChurchChoice church={church} onChange={setChurch} /> : null}
      {church || editingPrayer ? null : (
        <>
          <Field label="City" value={city} onChangeText={setCity} maxLength={limits.city} />
          <Field
            label="ZIP or postal code"
            value={zip}
            onChangeText={setZip}
            maxLength={limits.zip}
            autoCapitalize="characters"
            error={tried ? placeError || undefined : undefined}
          />
        </>
      )}
      {asksAudience ? (
        <AudienceChoice
          value={audience}
          onChange={setAudience}
          error={tried ? audienceError || undefined : undefined}
        />
      ) : null}
      {kind === "prayer" && !profileOnly && !editId ? (
        <View className="min-h-[56px] flex-row items-center gap-item">
          <View className="flex-1 gap-inline">
            <Note tone="plain">Post anonymously</Note>
            <Note>Your name is not shown with this prayer.</Note>
          </View>
          <Switch
            accessibilityLabel="Post anonymously"
            value={anonymous}
            onValueChange={setAnonymous}
            trackColor={{ true: colors.primary }}
          />
        </View>
      ) : null}
      {kind === "ministry" && !editId ? (
        <View className="gap-item">
          <Field
            label="My motivation (optional)"
            value={verseRef}
            onChangeText={setVerseRef}
            placeholder="A Bible reference, such as Acts 2:42"
            maxLength={60}
          />
          {verseRef.trim() ? (
            <Field
              label="The passage"
              value={verseText}
              onChangeText={setVerseText}
              placeholder="Type the words of the passage"
              multiline
              max={600}
            />
          ) : null}
        </View>
      ) : null}
      {error ? <Note tone="error">{error}</Note> : null}
      <Action
        label={editId ? "Save changes" : words.post}
        onPress={() => void submit()}
        busy={busy}
      />
      {editId ? null : <Note>Nothing is posted until you tap the button above.</Note>}
    </FormScreen>
  );
}

export default function NewPostScreen() {
  const { kind, way, edit, church } = useLocalSearchParams<{
    kind: string;
    way?: string;
    edit?: string;
    church?: string;
  }>();
  if (kind !== "ministry" && kind !== "need" && kind !== "prayer") return <Redirect href="/" />;
  return (
    <AuthGate>{(me) => <PostForm kind={kind} me={me} wayParam={way} editId={edit} churchParam={church} />}</AuthGate>
  );
}
