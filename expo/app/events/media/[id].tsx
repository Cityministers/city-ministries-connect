import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { AuthGate } from "@/components/AuthGate";
import { Action, FormScreen, Heading, Note, TextLink } from "@/components/Form";
import { VideoTile } from "@/components/VideoTile";
import { useToast } from "@/components/ui/Toast";
import {
  addEventPhoto,
  ApiError,
  finishEventVideo,
  getCommunityEvent,
  removeEventMedia,
  startEventVideo,
  type GetCommunityEventOutput,
} from "@/lib/api.gen";
import { serverWords } from "@/lib/api-words";
import { fonts } from "@/lib/kinds";
import { eventLimits } from "@/lib/limits";
import { canPickPhoto, pickPhoto, pickVideo, sendFile } from "@/lib/photo";
import { radius, useThemeColors } from "@/lib/theme";
import { videoStills } from "@/lib/video-cover";

type Media = GetCommunityEventOutput["media"];

function MediaForm({ id, fresh }: { id: string; fresh: boolean }) {
  const colors = useThemeColors();
  const toast = useToast();
  const [media, setMedia] = useState<Media | null>(null);
  const [title, setTitle] = useState("");
  const [failed, setFailed] = useState<"" | "load" | "host">("");
  const [busy, setBusy] = useState<"" | "photo" | "video">("");
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState(0);

  useEffect(() => {
    let live = true;
    setFailed("");
    getCommunityEvent({ id })
      .then((event) => {
        if (!live) return;
        if (!event.canEdit || event.canceled) return setFailed("host");
        setTitle(event.title);
        setMedia(event.media);
      })
      .catch(() => {
        if (live) setFailed("load");
      });
    return () => {
      live = false;
    };
  }, [id, ticket]);

  const words = (problem: unknown, what: "photo" | "video") => {
    const reason = problem instanceof Error ? problem.message : "";
    // The safety check's own words: the photo or video may not be shown, or could not be checked.
    const said = serverWords(problem);
    if (/can't be posted|couldn't check/i.test(said)) return said;
    if (problem instanceof ApiError && problem.status === 503)
      return `We couldn't check this ${what} right now. Try again in a minute.`;
    if (problem instanceof ApiError && problem.status === 403)
      return "Only the approved hosting church can add to this event.";
    if (problem instanceof ApiError && problem.status === 400 && media && full(media, what))
      return "This event already has as many as it can hold.";
    if (reason === "too-large")
      return what === "video"
        ? "That video is larger than 50 MB. Choose a shorter one."
        : "That photo is too large to send. Try another one.";
    if (reason === "unsupported") return "That kind of video can't be added. Choose an MP4 or MOV.";
    if (reason === "unavailable")
      return "Choosing from your library needs the newest version of the app.";
    return `The ${what} wasn't added. Check your connection and try again.`;
  };

  async function add(what: "photo" | "video") {
    setError("");
    try {
      if (what === "photo") {
        const photo = await pickPhoto();
        if (!photo) return;
        setBusy("photo");
        const added = await addEventPhoto({ id, photo: photo.base64 });
        setMedia((now) => [...(now ?? []), added]);
      } else {
        const video = await pickVideo();
        if (!video) return;
        setBusy("video");
        const frames = await videoStills(video.uri, video.seconds);
        const { uploadUrl, uploadId } = await startEventVideo({ id, type: video.type });
        await sendFile(uploadUrl, video);
        const added = await finishEventVideo({ id, uploadId, frames });
        setMedia((now) => [...(now ?? []), added]);
      }
    } catch (problem) {
      setError(words(problem, what));
    } finally {
      setBusy("");
    }
  }

  async function remove(mediaId: string) {
    const before = media ?? [];
    setMedia(before.filter((m) => m.id !== mediaId));
    try {
      await removeEventMedia({ id, mediaId });
      toast.show({ message: "Removed from the event" });
    } catch {
      setMedia(before);
      toast.show({ message: "That wasn't removed. Try again." });
    }
  }

  const done = () => router.replace({ pathname: "/events/[id]", params: { id } });
  if (failed)
    return (
      <FormScreen>
        <Heading>Photos and videos</Heading>
        <Note>
          {failed === "host"
            ? "Only the approved hosting church can change this event's photos and videos."
            : "This event couldn't be opened."}
        </Note>
        {failed === "load" ? (
          <Action label="Try again" onPress={() => setTicket((n) => n + 1)} />
        ) : null}
      </FormScreen>
    );
  if (!media)
    return (
      <FormScreen>
        <View className="gap-item" accessibilityLabel="Loading photos and videos">
          <View className="h-[36px] rounded-control bg-muted" />
          <View className="h-[200px] rounded-control bg-muted" />
        </View>
      </FormScreen>
    );
  return (
    <FormScreen>
      <Heading>Photos and videos</Heading>
      <Note>
        {`${fresh ? "Your event is published. " : ""}Add up to ${eventLimits.media} photos and videos to ${title || "this event"} (${eventLimits.videos} videos at most, 50 MB each). The first photo shows on the event's card.`}
      </Note>
      {media.map((item, index) => (
        <View key={item.id} className="gap-stack">
          {item.video ? (
            <VideoTile
              url={item.url}
              label={`video ${index + 1} of ${media.length}`}
              width={280}
              height={180}
            />
          ) : (
            <Image
              source={{ uri: item.url }}
              contentFit="cover"
              accessibilityLabel={`Photo ${index + 1} of ${media.length}`}
              className="bg-muted"
              style={{ width: 280, height: 180, borderRadius: radius.card }}
            />
          )}
          <TextLink
            label={`Remove ${item.video ? "video" : "photo"} ${index + 1}`}
            onPress={() => void remove(item.id)}
          />
        </View>
      ))}
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.foreground }}>
        {`${media.length} of ${eventLimits.media} added`}
      </Text>
      {error ? <Note tone="error">{error}</Note> : null}
      {!canPickPhoto ? (
        <Note>Choosing from your library needs the newest version of the app.</Note>
      ) : (
        <>
          <Action
            label="Add photo"
            kind="quiet"
            busy={busy === "photo"}
            disabled={busy !== "" || full(media, "photo")}
            onPress={() => void add("photo")}
          />
          <Action
            label={busy === "video" ? "Sending video…" : "Add video"}
            kind="quiet"
            busy={busy === "video"}
            disabled={busy !== "" || full(media, "video")}
            onPress={() => void add("video")}
          />
        </>
      )}
      <Action label="Done" onPress={done} />
    </FormScreen>
  );
}

function full(media: Media, what: "photo" | "video") {
  if (media.length >= eventLimits.media) return true;
  return what === "video" && media.filter((m) => m.video).length >= eventLimits.videos;
}

export default function EventMediaScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  return <AuthGate>{() => <MediaForm id={id} fresh={fresh === "1"} />}</AuthGate>;
}
