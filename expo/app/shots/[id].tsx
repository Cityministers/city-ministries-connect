import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { Pressable, Share, Text, View, type TextInputInstance } from "react-native";

import { Comments } from "@/components/Comments";

import { Action, FormScreen, Note, TextLink } from "@/components/Form";
import { KindIcon } from "@/components/KindIcon";
import { MinisterFace } from "@/components/MinisterShelf";
import { Choice, symbol } from "@/components/PersonActions";
import { shotPicture } from "@/components/ShotShelf";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { addShotComment, listShotComments, removeShot, removeShotComment } from "@/lib/api.gen";
import { counted } from "@/lib/counts";
import { useHome } from "@/lib/home";
import { fonts } from "@/lib/kinds";
import { eventLimits } from "@/lib/limits";
import {
  SAMPLE_SHOT_COMMENTS,
  sampleShot,
  shotKind,
  shotLength,
  useShotAmen,
  useShots,
  type ShotItem,
} from "@/lib/shots";
import { symbolProps } from "@/lib/symbols";
import { radius, useThemeColors } from "@/lib/theme";

/**
 * One shot, laid out like a post on the website: its picture with Play, what it is, who posted it,
 * then Message, Amen, Comment and Share, the comments, and Report and Block last.
 */
function Shot({ shot }: { shot: ShotItem }) {
  const colors = useThemeColors();
  const toast = useToast();
  const home = useHome();
  const amen = useShotAmen(shot);
  const commentBox = useRef<TextInputInstance>(null);
  const [comments, setComments] = useState(shot.comments);
  const [more, setMore] = useState(false);
  const [removing, setRemoving] = useState(false);
  const picture = shotPicture(shot);
  const line = { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 } as const;
  const sampleOnly = (what: string) =>
    toast.show({ message: `This is a sample shot. ${what} on real shots.` });

  function play() {
    if (!shot.videoUrl) return toast.show({ message: "This video is unavailable right now." });
    void WebBrowser.openBrowserAsync(shot.videoUrl);
  }

  async function share() {
    try {
      await Share.share({
        message: [
          `${shot.title}${shot.place ? ` (${shot.place})` : ""}, a neighborhood video on City Ministers.`,
          home.data?.siteUrl,
        ]
          .filter(Boolean)
          .join(" "),
      });
    } catch {
      toast.show({ message: "Sharing isn't available on this device" });
    }
  }

  async function remove() {
    setRemoving(true);
    try {
      await removeShot({ id: shot.id });
      toast.show({ message: "Your shot was removed" });
      router.back();
    } catch {
      toast.show({ message: "We couldn't remove it. Try again." });
      setRemoving(false);
    }
  }

  return (
    <>
      <Pressable
        onPress={play}
        accessibilityRole="button"
        accessibilityLabel={`Play ${shot.title}, ${shotLength(shot.seconds)}`}
        className="items-center justify-center self-center overflow-hidden bg-muted active:opacity-80"
        // The height is set before the picture arrives, so the title below never jumps.
        style={{ width: "100%", maxWidth: 300, aspectRatio: 9 / 16, borderRadius: radius.card }}
      >
        {picture ? (
          <Image
            source={picture}
            contentFit="cover"
            transition={150}
            accessible={false}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
          />
        ) : null}
        <View
          className="h-[76px] w-[76px] items-center justify-center rounded-full"
          style={{ backgroundColor: `${colors.background}CC` }}
        >
          <SymbolView
            {...symbolProps("play.fill")}
            size={34}
            tintColor={colors.primary}
            style={{ width: 34, height: 34 }}
          />
        </View>
      </Pressable>
      <View className="gap-stack">
        <Text
          style={{
            fontFamily: fonts.bodyBold,
            fontSize: 15,
            lineHeight: 20,
            letterSpacing: 1.5,
            color: colors.primary,
          }}
        >
          {`${shotKind(shot.kind).toUpperCase()}${shot.place ? ` · ${shot.place.toUpperCase()}` : ""}`}
        </Text>
        <Text
          accessibilityRole="header"
          style={{
            fontFamily: fonts.display,
            fontSize: 30,
            lineHeight: 37,
            color: colors.foreground,
          }}
        >
          {shot.title}
        </Text>
      </View>
      {shot.description ? (
        <Text style={{ ...line, fontSize: 19, lineHeight: 28, color: colors.foreground }}>
          {shot.description}
        </Text>
      ) : null}
      {shot.sample ? (
        <Note>Sample shot with made-up details and a short sample video, for trying out this page.</Note>
      ) : null}
      {shot.waiting ? (
        <Note>Waiting for approval. Only you can see this shot until it is approved.</Note>
      ) : null}
      <View className="flex-row items-center gap-item">
        <MinisterFace url={shot.authorPhotoUrl} size={52} />
        <View className="flex-1">
          <Text style={{ ...line, color: colors.mutedForeground }}>Posted by</Text>
          <Text
            style={{
              fontFamily: fonts.bodyBold,
              fontSize: 19,
              lineHeight: 25,
              color: colors.foreground,
            }}
          >
            {shot.mine ? "You" : shot.author || "A neighbor"}
          </Text>
        </View>
      </View>
      <View className="gap-stack">
        {shot.mine || shot.waiting ? null : (
          <Action
            label="Message"
            onPress={() =>
              shot.sample
                ? sampleOnly("Messages work")
                : router.push({ pathname: "/shots/contact/[id]", params: { id: shot.id } })
            }
          />
        )}
        <Action
          label={`Play video · ${shotLength(shot.seconds)}`}
          kind={shot.mine || shot.waiting ? undefined : "quiet"}
          onPress={play}
        />
        {shot.waiting ? null : (
          <View className="flex-row flex-wrap gap-stack">
            <Choice
              label={counted("Amen", amen.amens)}
              hint={amen.amened ? "You said Amen. Tap to take it back" : undefined}
              on={amen.amened}
              icon={(color) => <KindIcon kind="prayers" size={22} color={color} />}
              onPress={amen.toggle}
            />
            <Choice
              label={counted("Comment", comments)}
              icon={symbol("bubble.left")}
              onPress={() => commentBox.current?.focus()}
            />
            <Choice
              label="Share"
              icon={symbol("square.and.arrow.up")}
              onPress={() => void share()}
            />
          </View>
        )}
      </View>
      {shot.waiting ? null : (
        <Comments
          inputRef={commentBox}
          onCount={setComments}
          of={{
            id: shot.id,
            sample: Boolean(shot.sample),
            noun: "video",
            path: `/shots/${shot.id}`,
            reportKind: "shotComment",
            samples: SAMPLE_SHOT_COMMENTS,
            max: eventLimits.comment.max,
            list: (id) => listShotComments({ id }).then((r) => r.comments),
            add: (id, body) => addShotComment({ id, body }),
            remove: (id) => removeShotComment({ id }),
          }}
        />
      )}
      {shot.mine ? (
        <Action
          label="Remove my shot"
          kind="danger"
          busy={removing}
          onPress={() => void remove()}
        />
      ) : more ? (
        <View className="flex-row flex-wrap gap-x-group">
          <TextLink
            label="Report this shot"
            onPress={() =>
              shot.sample ? sampleOnly("Reporting works") : router.push(`/report/shot/${shot.id}`)
            }
          />
          <TextLink
            label="Block this member"
            onPress={() =>
              shot.sample ? sampleOnly("Blocking works") : router.push(`/block/shot/${shot.id}`)
            }
          />
        </View>
      ) : (
        <TextLink label="More options" onPress={() => setMore(true)} />
      )}
    </>
  );
}

export default function ShotScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const sample = sampleShot(id);
  const found = useShots("", id);
  const shot = sample ?? found.shots?.find((entry) => entry.id === id);

  // Once it is reported or its member is blocked, there is nothing left to show here.
  const shown = useRef(false);
  if (shot) shown.current = true;
  const gone = !sample && found.status === "ready" && !shot;
  useEffect(() => {
    if (gone && shown.current && router.canGoBack()) router.back();
  }, [gone]);

  return (
    <FormScreen>
      {shot ? (
        <Shot shot={shot} />
      ) : found.status === "loading" ? (
        <View className="gap-item" accessibilityLabel="Loading">
          <View className="h-[420px] rounded-card bg-muted" />
          <View className="h-[28px] w-2/3 rounded-control bg-muted" />
        </View>
      ) : (
        <View className="items-start gap-item">
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 17,
              lineHeight: 24,
              color: colors.foreground,
            }}
          >
            {found.status === "failed"
              ? "We couldn't load this shot. Check your connection and try again."
              : "This shot is no longer here."}
          </Text>
          {found.status === "failed" ? (
            <Button onPress={found.retry}>Try again</Button>
          ) : (
            <Button onPress={() => router.dismissTo("/")}>Back to home</Button>
          )}
        </View>
      )}
    </FormScreen>
  );
}
